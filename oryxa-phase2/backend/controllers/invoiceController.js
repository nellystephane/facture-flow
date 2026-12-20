const Invoice = require('../models/Invoice');
const { resolveDocumentCurrency } = require('../utils/currency');
const Payment = require('../models/Payment');
const Client = require('../models/Client');
const Service = require('../models/Service');
const User = require('../models/User');
const { nextNumber } = require('../models/Counter');
const { paginationParams, paginatedResponse } = require('../utils/pagination');
const { buildInvoicePdf } = require('../utils/pdfBuilder');
const { permissionsDe, verifierLimiteFactures } = require('../utils/permissions');
const { enregistrerActivite } = require('../utils/activityLog');
const email = require('../utils/email');

const asyncHandler = require('../middleware/asyncHandler');

// Le numéro de facture n'est JAMAIS accepté depuis le client (voir
// models/Counter.js) : c'est un document légal, sa numérotation doit être
// infalsifiable, séquentielle et jamais réattribuée.
const nextInvoiceNumber = (owner) => nextNumber(owner, 'facture');

// Une fois qu'une facture est sortie de l'état "brouillon", elle constitue
// un document légal envoyé/vu/payé par le client : on ne l'édite plus et on
// ne la supprime plus. On l'annule (statut "annulee") si besoin, on ne la
// falsifie pas après coup.
const MODIFIABLE_STATUTS = ['brouillon'];
const EMECEF_LOCKED_STATUSES = ['submitting', 'pending_confirmation', 'confirming', 'cancelling', 'unknown', 'confirmed'];

function fiscalisationLockResponse(res, fiscalStatus) {
  return res.status(409).json({
    message: 'Cette facture est liée à une demande e-MECeF en cours, confirmée ou incertaine. Sa modification ou sa suppression est bloquée pour éviter un écart avec la DGI.',
    code: 'EMECEF_STATE_LOCKS_INVOICE',
    fiscalisationStatus: fiscalStatus,
  });
}

function paymentUrlFor(invoice) {
  const base = process.env.CLIENT_URL_PUBLIC || (process.env.CLIENT_URL || '').split(',')[0];
  if (!base || !invoice.publicToken) return null;
  return `${base.replace(/\/$/, '')}/payer/${invoice.publicToken}`;
}

// -----------------------------------------------------------------------
// Limite de factures/mois : voir config/plans.js (source unique de vérité)
// et utils/permissions.js pour la logique de vérification.
async function verifierLimiteGratuite(userId) {
  const user = await User.findById(userId);
  if (!user) return null;
  return verifierLimiteFactures(Invoice, user);
}

const ALLOWED = ['client', 'objet', 'dateEmission', 'dateEcheance', 'items', 'modeFacturation', 'fiscalClient', 'remise', 'tva', 'notes', 'template', 'fraisSupportesPar', 'devise', 'tauxChange'];

function pickFields(body) {
  const o = {};
  ALLOWED.forEach((f) => { if (body[f] !== undefined) o[f] = body[f]; });
  return o;
}

// Validation serveur du parcours normalisé : le frontend ne peut pas choisir
// une devise ou un taux global incompatibles et chaque ligne doit porter un
// groupe et un taux récupérés depuis les options DGI. Le backend e-MECeF
// revalide ensuite les taux avec la réponse DGI au moment de la transmission.
function validateInvoiceMode(data, existing = null) {
  const mode = data.modeFacturation || existing?.modeFacturation || 'commerciale';
  if (mode !== 'normalisee') return null;
  const devise = data.devise || existing?.devise || 'XOF';
  const remise = data.remise !== undefined ? Number(data.remise) : Number(existing?.remise || 0);
  const items = data.items || existing?.items || [];
  if (devise !== 'XOF') return 'Une facture normalisée e-MECeF doit être libellée en FCFA (XOF).';
  if (remise !== 0) return 'La remise globale n’est pas prise en charge dans le parcours e-MECeF.';
  if (!Array.isArray(items) || !items.length) return 'Ajoutez au moins un article à la facture normalisée.';
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!['A', 'B', 'C', 'D', 'E', 'F'].includes(item.taxGroup)) return `Sélectionnez un groupe fiscal DGI pour l’article ${i + 1}.`;
    const rate = Number(item.taxRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) return `Le taux fiscal de l’article ${i + 1} est invalide.`;
    const specific = Number(item.taxSpecific || 0);
    if (!Number.isSafeInteger(specific) || specific < 0) return `La taxe spécifique de l’article ${i + 1} doit être un montant entier positif ou nul.`;
  }
  return null;
}

exports.getInvoices = asyncHandler(async (req, res) => {
  const { statut, client, q } = req.query;
  const { page, limit, skip } = paginationParams(req.query);
  const filter = { owner: req.userId };
  if (statut) filter.statut = statut;
  if (client) filter.client = client;
  if (q && q.trim()) {
    const re = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingClients = await Client.find({ owner: req.userId, nom: re }).select('_id');
    filter.$or = [{ numero: re }, { client: { $in: matchingClients.map((c) => c._id) } }];
  }
  const [items, total] = await Promise.all([
    Invoice.find(filter)
      .populate('client', 'nom entreprise email telephone whatsapp')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Invoice.countDocuments(filter),
  ]);
  res.json(paginatedResponse(items, total, page, limit));
});

exports.previewInvoicePdf = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  const data = pickFields(req.body);
  const client = await Client.findOne({ _id: data.client, owner: req.userId });
  if (!client) return res.status(404).json({ message: 'Client introuvable.' });
  if (data.template && !permissionsDe(user).peutUtiliserModele(data.template)) data.template = 'classique';
  const invoice = {
    ...data,
    numero: 'APERÇU',
    statut: 'brouillon',
    dateEmission: data.dateEmission || new Date(),
    client,
  };
  const buffer = await buildInvoicePdf({ invoice, user, paymentUrl: null });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="Apercu-facture.pdf"');
  res.send(buffer);
});

exports.getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.userId })
    .populate('client')
    .populate('quote');
  if (!invoice) return res.status(404).json({ message: 'Facture introuvable' });
  res.json(invoice);
});

exports.createInvoice = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  const limite = await verifierLimiteFactures(Invoice, user);
  if (limite) return res.status(403).json(limite);

  const data = pickFields(req.body);
  if (!data.client) return res.status(400).json({ message: 'Le client est requis' });
  const dev = resolveDocumentCurrency(data, user.devise);
  if (dev.error) return res.status(400).json({ message: dev.error });
  Object.assign(data, dev.fields);
  const modeError = validateInvoiceMode(data);
  if (modeError) return res.status(400).json({ message: modeError });
  data.owner = req.userId;
  data.numero = await nextInvoiceNumber(req.userId);
  if (data.template && !permissionsDe(user).peutUtiliserModele(data.template)) {
    data.template = 'classique';
  }
  const invoice = await Invoice.create(data);
  await invoice.populate('client');
  enregistrerActivite(req, { action: 'facture.creee', ressource: 'facture', ressourceId: invoice._id, details: `Facture ${invoice.numero} créée` });
  res.status(201).json(invoice);
});

// -----------------------------------------------------------------------
// Vente au comptoir : une vente encaissée sur-le-champ (espèces, Mobile Money
// reçu en main propre...) sans client enregistré. Crée la facture, enregistre
// le paiement et la marque payée en une seule action.
// POST /api/invoices/vente-rapide { items, methode?, client?, remise?, tva? }
// -----------------------------------------------------------------------
exports.venteRapide = asyncHandler(async (req, res) => {
  const { computeInvoiceTotals } = require('../utils/invoiceTotals');
  const { syncInvoiceStatus } = require('../utils/invoicePayments');
  const user = await User.findById(req.userId);
  const limite = await verifierLimiteFactures(Invoice, user);
  if (limite) return res.status(403).json(limite);

  const items = (req.body.items || []).map((i) => ({ description: i.description, quantite: i.quantite, prixUnitaire: i.prixUnitaire, service: i.service || null }));
  if (!items.length) return res.status(400).json({ message: 'Ajoutez au moins un article.' });

  let clientId = req.body.client;
  if (clientId) {
    const c = await Client.findOne({ _id: clientId, owner: req.userId }).select('_id');
    if (!c) return res.status(404).json({ message: 'Client introuvable' });
  } else {
    // Un seul « Client de passage » par compte, réutilisé pour toutes les ventes comptoir.
    const passage = await Client.findOneAndUpdate(
      { owner: req.userId, nom: 'Client de passage', notes: 'Client créé automatiquement pour les ventes au comptoir.' },
      { $setOnInsert: { owner: req.userId, nom: 'Client de passage', notes: 'Client créé automatiquement pour les ventes au comptoir.' } },
      { upsert: true, returnDocument: 'after' }
    );
    clientId = passage._id;
  }

  const invoice = await Invoice.create({
    owner: req.userId,
    client: clientId,
    numero: await nextInvoiceNumber(req.userId),
    objet: 'Vente au comptoir',
    dateEmission: Date.now(),
    items,
    remise: req.body.remise || 0,
    tva: req.body.tva || 0,
    statut: 'envoyee',
  });
  const { totalDu } = computeInvoiceTotals(invoice);
  const payment = await Payment.create({
    owner: req.userId,
    invoice: invoice._id,
    montant: totalDu,
    montantFacture: totalDu,
    montantClientPaye: totalDu,
    methode: req.body.methode || 'especes',
    origine: 'manuel',
    statut: 'complete',
    note: 'Vente au comptoir',
    receiptNumber: await nextNumber(req.userId, 'recu'),
  });
  await syncInvoiceStatus(invoice);
  await invoice.populate('client');
  enregistrerActivite(req, { action: 'facture.vente_rapide', ressource: 'facture', ressourceId: invoice._id, details: `Vente au comptoir ${invoice.numero} (${totalDu} FCFA)` });
  res.status(201).json({ invoice, payment });
});

exports.updateInvoice = asyncHandler(async (req, res) => {
  const existing = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
  if (!existing) return res.status(404).json({ message: 'Facture introuvable' });
  if (!MODIFIABLE_STATUTS.includes(existing.statut)) {
    return res.status(409).json({
      message: "Cette facture a déjà été envoyée : elle ne peut plus être modifiée. Annulez-la (statut « Annulée ») puis créez-en une nouvelle si besoin.",
      code: 'INVOICE_NOT_EDITABLE',
    });
  }
  const fiscalStatus = existing.fiscalisation?.status || 'non_emise';
  if (EMECEF_LOCKED_STATUSES.includes(fiscalStatus)) return fiscalisationLockResponse(res, fiscalStatus);
  const updates = pickFields(req.body);
  const dev = resolveDocumentCurrency(updates, null, existing);
  if (dev.error) return res.status(400).json({ message: dev.error });
  delete updates.devise; delete updates.tauxChange;
  Object.assign(updates, dev.fields);
  const modeError = validateInvoiceMode(updates, existing);
  if (modeError) return res.status(400).json({ message: modeError });
  if (updates.template) {
    const user = await User.findById(req.userId);
    if (!permissionsDe(user).peutUtiliserModele(updates.template)) {
      updates.template = 'classique';
    }
  }
  const invoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId, statut: { $in: MODIFIABLE_STATUTS }, 'fiscalisation.status': { $nin: EMECEF_LOCKED_STATUSES } },
    updates,
    { returnDocument: 'after' }
  ).populate('client');
  if (!invoice) {
    const latest = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
    const fiscalStatusNow = latest?.fiscalisation?.status || 'non_emise';
    if (latest && EMECEF_LOCKED_STATUSES.includes(fiscalStatusNow)) return fiscalisationLockResponse(res, fiscalStatusNow);
    return res.status(409).json({ message: 'La facture a changé pendant la modification. Actualisez-la avant de réessayer.', code: 'INVOICE_CONCURRENT_UPDATE' });
  }
  res.json(invoice);
});

// Seule transition de statut déclenchable manuellement : l'annulation.
// Toutes les autres (envoyée, vue, payée, en retard) résultent d'une
// action réelle ailleurs dans le code — jamais d'un choix libre ici.
exports.patchInvoiceStatus = asyncHandler(async (req, res) => {
  const existing = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
  if (!existing) return res.status(404).json({ message: 'Facture introuvable' });
  if (existing.statut === 'payee') {
    return res.status(409).json({ message: 'Une facture déjà payée ne peut pas être annulée.', code: 'INVOICE_NOT_CANCELLABLE' });
  }
  if (existing.statut === 'annulee') {
    return res.status(409).json({ message: 'Cette facture est déjà annulée.', code: 'INVOICE_NOT_CANCELLABLE' });
  }
  const fiscalStatus = existing.fiscalisation?.status || 'non_emise';
  if (EMECEF_LOCKED_STATUSES.includes(fiscalStatus)) {
    return res.status(409).json({
      message: fiscalStatus === 'confirmed'
        ? 'Cette facture a été fiscalisée par la DGI. Son annulation directe est bloquée ; la procédure d’avoir n’est pas encore prise en charge.'
        : 'Une demande e-MECeF est en cours ou son résultat est incertain. Réglez ou vérifiez d’abord son état auprès de la DGI avant d’annuler la facture Oryxa.',
      code: 'EMECEF_STATE_BLOCKS_CANCEL',
      fiscalisationStatus: fiscalStatus,
    });
  }
  const annulee = await Invoice.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId, statut: { $nin: ['payee', 'annulee'] }, 'fiscalisation.status': { $nin: EMECEF_LOCKED_STATUSES } },
    { $set: { statut: 'annulee' } },
    { new: true }
  );
  if (!annulee) {
    const latest = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
    const latestFiscalStatus = latest?.fiscalisation?.status || 'non_emise';
    if (latest && EMECEF_LOCKED_STATUSES.includes(latestFiscalStatus)) {
      return res.status(409).json({ message: 'Une demande e-MECeF est en cours ou son résultat est incertain. Vérifiez d’abord son état auprès de la DGI.', code: 'EMECEF_STATE_BLOCKS_CANCEL', fiscalisationStatus: latestFiscalStatus });
    }
    return res.status(409).json({ message: 'La facture a changé pendant l’annulation. Actualisez-la avant de réessayer.', code: 'INVOICE_NOT_CANCELLABLE' });
  }
  require('../utils/stock').restituerStockFacture(annulee._id).catch(() => {});
  await annulee.populate('client');
  enregistrerActivite(req, { action: 'facture.annulee', ressource: 'facture', ressourceId: annulee._id, details: `Facture ${annulee.numero} annulée` });
  res.json(annulee);
});


exports.revokePublicLink = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
  if (!invoice) return res.status(404).json({ message: 'Facture introuvable' });
  invoice.publicAccessRevoked = true;
  await invoice.save();
  res.json({ message: 'Lien public révoqué.', invoice });
});

exports.regeneratePublicLink = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
  if (!invoice) return res.status(404).json({ message: 'Facture introuvable' });
  const crypto = require('crypto');
  invoice.publicToken = crypto.randomBytes(32).toString('hex');
  invoice.publicAccessRevoked = false;
  await invoice.save();
  res.json({ message: 'Nouveau lien public généré.', invoice });
});

exports.deleteInvoice = asyncHandler(async (req, res) => {
  const existing = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
  if (!existing) return res.status(404).json({ message: 'Facture introuvable' });
  if (!MODIFIABLE_STATUTS.includes(existing.statut)) {
    return res.status(409).json({
      message: "Cette facture a déjà été envoyée : elle ne peut plus être supprimée, pour garder une numérotation fiable. Utilisez plutôt le statut « Annulée ».",
      code: 'INVOICE_NOT_DELETABLE',
    });
  }
  const fiscalStatus = existing.fiscalisation?.status || 'non_emise';
  if (EMECEF_LOCKED_STATUSES.includes(fiscalStatus)) return fiscalisationLockResponse(res, fiscalStatus);
  const deleted = await Invoice.findOneAndDelete({
    _id: req.params.id,
    owner: req.userId,
    statut: { $in: MODIFIABLE_STATUTS },
    'fiscalisation.status': { $nin: EMECEF_LOCKED_STATUSES },
  });
  if (!deleted) {
    const latest = await Invoice.findOne({ _id: req.params.id, owner: req.userId });
    const fiscalStatusNow = latest?.fiscalisation?.status || 'non_emise';
    if (latest && EMECEF_LOCKED_STATUSES.includes(fiscalStatusNow)) return fiscalisationLockResponse(res, fiscalStatusNow);
    return res.status(409).json({ message: 'La facture a changé pendant la suppression. Actualisez-la avant de réessayer.', code: 'INVOICE_NOT_DELETABLE' });
  }
  await Payment.deleteMany({ invoice: deleted._id });
  res.json({ message: 'Facture supprimée' });
});

// Convertit un devis en facture
// Logique partagée : convertit un devis en facture brouillon. Utilisée à la
// fois par l'action manuelle du propriétaire (ci-dessous) et par
// l'acceptation automatique côté client (voir publicController.respondPublicQuote).
// On ne vérifie PAS la limite du plan Gratuit ici quand l'appel vient du
// client (la limite ne doit jamais bloquer silencieusement l'acceptation
// d'un devis par un client) — c'est à l'appelant de décider s'il vérifie.
async function creerFactureDepuisDevis(quote, ownerId) {
  const invoice = await Invoice.create({
    owner: ownerId,
    client: quote.client,
    quote: quote._id,
    numero: await nextInvoiceNumber(ownerId),
    objet: quote.objet,
    dateEmission: Date.now(),
    items: quote.items.map(i => ({ description: i.description, quantite: i.quantite, prixUnitaire: i.prixUnitaire })),
    devise: quote.devise || 'XOF',
    tauxChange: quote.tauxChange || 1,
    remise: quote.remise,
    tva: quote.tva,
    notes: quote.notes,
    statut: 'brouillon',
  });
  await invoice.populate('client');
  return invoice;
}
exports.creerFactureDepuisDevis = creerFactureDepuisDevis;

exports.createFromQuote = asyncHandler(async (req, res) => {
  const limite = await verifierLimiteGratuite(req.userId);
  if (limite) return res.status(403).json(limite);

  const Quote = require('../models/Quote');
  const quote = await Quote.findOne({ _id: req.params.id, owner: req.userId });
  if (!quote) return res.status(404).json({ message: 'Devis introuvable' });

  const invoice = await creerFactureDepuisDevis(quote, req.userId);
  quote.statut = 'accepte';
  quote.invoiceGeneree = invoice._id;
  await quote.save();
  res.status(201).json(invoice);
});

// -----------------------------------------------------------------------
// FONCTIONNALITÉ PREMIUM : facturer directement un client sur la base d'un
// tarif préconçu (Service), sans passer par un devis. Idéal quand le client
// demande une prestation déjà cataloguée — gain de temps immédiat.
// POST /api/invoices/from-service  { serviceId, clientId, quantite?, prixUnitaire?, dateEcheance? }
// -----------------------------------------------------------------------
exports.createFromService = asyncHandler(async (req, res) => {
  const { serviceId, clientId, quantite, prixUnitaire, dateEcheance, objet } = req.body;
  if (!serviceId || !clientId) return res.status(400).json({ message: 'Service et client requis' });

  const service = await Service.findOne({ _id: serviceId, owner: req.userId });
  if (!service) return res.status(404).json({ message: 'Tarif introuvable' });
  const client = await Client.findOne({ _id: clientId, owner: req.userId });
  if (!client) return res.status(404).json({ message: 'Client introuvable' });

  const invoice = await Invoice.create({
    owner: req.userId,
    client: clientId,
    numero: await nextInvoiceNumber(req.userId),
    objet: objet || service.nom,
    dateEmission: Date.now(),
    dateEcheance: dateEcheance || null,
    items: [{
      description: service.nom,
      quantite: quantite && quantite > 0 ? quantite : 1,
      // Prix ajustable au cas par cas pour ce client, tout en partant du tarif homogène défini.
      prixUnitaire: prixUnitaire !== undefined ? prixUnitaire : service.prix,
    }],
    statut: 'brouillon',
  });
  await invoice.populate('client');
  res.status(201).json(invoice);
});

// -----------------------------------------------------------------------
// Envoi RÉEL de la facture par email (avec PDF joint + lien de paiement).
// POST /api/invoices/:id/envoyer  { message? }
// -----------------------------------------------------------------------
exports.sendInvoiceEmail = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.userId }).populate('client');
  if (!invoice) return res.status(404).json({ message: 'Facture introuvable' });
  // Garde-fou absolu : aucune facture du parcours normalisé ne peut partir
  // au client avant confirmation DGI et récupération du QR code.
  if (invoice.modeFacturation === 'normalisee' && (
    invoice.fiscalisation?.status !== 'confirmed' ||
    !invoice.fiscalisation?.codeMECeFDGI ||
    !invoice.fiscalisation?.qrCode
  )) {
    return res.status(409).json({
      message: 'Envoi bloqué : la facture normalisée doit d’abord être confirmée par la DGI et disposer de son code MECeF et de son QR code.',
      code: 'EMECEF_CONFIRMATION_REQUIRED',
      fiscalisationStatus: invoice.fiscalisation?.status || 'non_emise',
    });
  }
  if (!invoice.client?.email) {
    return res.status(400).json({ message: "Ce client n'a pas d'adresse email enregistrée." });
  }

  const user = await User.findById(req.userId);
  const paymentUrl = paymentUrlFor(invoice);
  const pdfBuffer = await buildInvoicePdf({ invoice, user, paymentUrl });

  try {
    await email.sendInvoiceEmail({ to: invoice.client.email, invoice, user, pdfBuffer, paymentUrl });
  } catch (err) {
    if (err.code === 'EMAIL_NOT_CONFIGURED') {
      return res.status(503).json({
        message: "L'envoi d'email n'est pas configuré côté serveur. Ajoutez les variables BREVO_SMTP_* dans backend/.env.",
        code: 'EMAIL_NOT_CONFIGURED',
      });
    }
    console.error("Échec d'envoi email:", err.message);
    return res.status(502).json({ message: "Échec de l'envoi de l'email. Réessayez plus tard." });
  }

  if (invoice.statut === 'brouillon') invoice.statut = 'envoyee';
  invoice.dateEnvoi = new Date();
  await invoice.save();
  require('../utils/stock').appliquerStockFacture(invoice._id).catch(() => {});

  res.json({ message: 'Facture envoyée par email.', invoice, paymentUrl });
});

// -----------------------------------------------------------------------
// Export comptable (CSV) — avantage Pro/Business (gaté au niveau de la
// route via requireFeature('exportComptable')). Volontairement un CSV
// simple plutôt qu'un format propriétaire.
// GET /api/invoices/export?from=YYYY-MM-DD&to=YYYY-MM-DD&statut=payee
// -----------------------------------------------------------------------
// -----------------------------------------------------------------------
// Export comptable (Excel) — avantage Pro/Business (gaté au niveau de la
// route via requireFeature('exportComptable')). Un vrai .xlsx avec mise en
// forme (exceljs), pas un CSV brut : cohérent avec le fait que ce soit un
// avantage payant — le style doit être à la hauteur.
// GET /api/invoices/export?from=YYYY-MM-DD&to=YYYY-MM-DD&statut=payee
// -----------------------------------------------------------------------
const ROUGE_ORYXA = 'FFD9524D';
const NOIR_ORYXA = 'FF0A0A0C';
const GRIS_CLAIR = 'FFF7F7F8';

function styleEntete(ligne) {
  ligne.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ROUGE_ORYXA } };
    cell.alignment = { vertical: 'middle' };
  });
  ligne.height = 22;
}

function styleTitre(ligne, taille = 15) {
  ligne.eachCell((cell) => {
    cell.font = { bold: true, size: taille, color: { argb: NOIR_ORYXA } };
  });
}

const FORMAT_MONTANT = () => '#,##0 "FCFA"';

exports.exportComptable = asyncHandler(async (req, res) => {
  const ExcelJS = require('exceljs');
  const { from, to, statut } = req.query;
  const filter = { owner: req.userId };
  if (statut) filter.statut = statut;
  if (from || to) {
    filter.dateEmission = {};
    if (from) filter.dateEmission.$gte = new Date(from);
    if (to) filter.dateEmission.$lte = new Date(to);
  }

  const [user, invoices] = await Promise.all([
    User.findById(req.userId),
    Invoice.find(filter).populate('client', 'nom entreprise ifu').sort({ dateEmission: 1 }),
  ]);

  const invoiceIds = invoices.map((i) => i._id);
  const paiements = await Payment.find({ owner: req.userId, invoice: { $in: invoiceIds }, statut: 'complete' })
    .populate({ path: 'invoice', select: 'numero client', populate: { path: 'client', select: 'nom entreprise' } })
    .sort({ date: 1 });

  const periode = from || to
    ? `Période : ${from ? new Date(from).toLocaleDateString('fr-FR') : '…'} → ${to ? new Date(to).toLocaleDateString('fr-FR') : '…'}`
    : 'Toutes les factures';

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Oryxa';
  workbook.created = new Date();

  // ===== Onglet 1 : Factures =====
  const wsFactures = workbook.addWorksheet('Factures', { views: [{ state: 'frozen', ySplit: 5 }] });
  wsFactures.mergeCells('A1:K1');
  wsFactures.getCell('A1').value = `${user.entreprise || user.nom} — Export des factures`;
  styleTitre(wsFactures.getRow(1));
  wsFactures.mergeCells('A2:K2');
  wsFactures.getCell('A2').value = `${periode} — généré le ${new Date().toLocaleDateString('fr-FR')}`;
  wsFactures.getCell('A2').font = { italic: true, size: 9.5, color: { argb: 'FF6B7280' } };

  const enteteFactures = wsFactures.getRow(4);
  enteteFactures.values = ['Numéro', 'Date émission', 'Échéance', 'Client', 'IFU client', 'Type', 'Code MECeF/DGI', 'Statut', 'Total HT', 'TVA et taxes', 'Total TTC'];
  styleEntete(enteteFactures);

  const STATUT_LABEL = { brouillon: 'En attente d\'envoi', envoyee: 'Envoyée', vue: 'Vue', payee: 'Payée', en_retard: 'En retard', annulee: 'Annulée' };

  let ligneIdx = 5;
  let totalHT = 0, totalTTC = 0;
  invoices.forEach((inv, i) => {
    const fiscal = inv.fiscalisation || {};
    const confirmee = fiscal.status === 'confirmed';
    // Une facture normalisée confirmée est comptabilisée au montant fiscal confirmé par la DGI.
    const ttc = confirmee && fiscal.dgiTotal != null ? Number(fiscal.dgiTotal) : inv.totalTTC;
    const ht = inv.totalHT;
    const row = wsFactures.getRow(ligneIdx);
    row.values = [
      inv.numero,
      inv.dateEmission ? new Date(inv.dateEmission) : '',
      inv.dateEcheance ? new Date(inv.dateEcheance) : '',
      inv.client?.entreprise || inv.client?.nom || '',
      inv.client?.ifu || '',
      inv.modeFacturation === 'normalisee' ? `Normalisée ${fiscal.invoiceType || 'FV'}` : 'Commerciale',
      confirmee ? (fiscal.codeMECeFDGI || '') : '',
      STATUT_LABEL[inv.statut] || inv.statut,
      ht,
      ttc - ht,
      ttc,
    ];
    row.getCell(2).numFmt = 'dd/mm/yyyy';
    row.getCell(3).numFmt = 'dd/mm/yyyy';
    [9, 10, 11].forEach((c) => { row.getCell(c).numFmt = FORMAT_MONTANT(); row.getCell(c).alignment = { horizontal: 'right' }; });
    if (i % 2 === 0) {
      row.eachCell((cell) => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRIS_CLAIR } }; });
    }
    totalHT += ht;
    totalTTC += ttc;
    ligneIdx += 1;
  });

  const totalRow = wsFactures.getRow(ligneIdx + 1);
  totalRow.values = ['', '', '', '', '', '', '', `${invoices.length} facture(s)`, totalHT, totalTTC - totalHT, totalTTC];
  totalRow.eachCell((cell) => { cell.font = { bold: true }; cell.border = { top: { style: 'medium', color: { argb: NOIR_ORYXA } } }; });
  [9, 10, 11].forEach((c) => { totalRow.getCell(c).numFmt = FORMAT_MONTANT(); totalRow.getCell(c).alignment = { horizontal: 'right' }; });

  wsFactures.columns = [
    { width: 16 }, { width: 14 }, { width: 14 }, { width: 26 }, { width: 16 }, { width: 16 }, { width: 32 }, { width: 14 }, { width: 15 }, { width: 15 }, { width: 15 },
  ];

  // ===== Onglet 2 : Paiements =====
  const wsPaiements = workbook.addWorksheet('Paiements', { views: [{ state: 'frozen', ySplit: 5 }] });
  wsPaiements.mergeCells('A1:F1');
  wsPaiements.getCell('A1').value = `${user.entreprise || user.nom} — Paiements reçus`;
  styleTitre(wsPaiements.getRow(1));
  wsPaiements.mergeCells('A2:F2');
  wsPaiements.getCell('A2').value = `${periode} — généré le ${new Date().toLocaleDateString('fr-FR')}`;
  wsPaiements.getCell('A2').font = { italic: true, size: 9.5, color: { argb: 'FF6B7280' } };

  const METHODE_LABEL = { especes: 'Espèces', mtn_money: 'MTN Money', moov_money: 'Moov Money', carte: 'Carte', virement: 'Virement', autre: 'Autre' };
  const enteentePaiements = wsPaiements.getRow(4);
  enteentePaiements.values = ['Date', 'Facture', 'Client', 'Montant', 'Méthode', 'Référence'];
  styleEntete(enteentePaiements);

  let ligneP = 5;
  let totalPaye = 0;
  paiements.forEach((p, i) => {
    const row = wsPaiements.getRow(ligneP);
    row.values = [
      p.date ? new Date(p.date) : '',
      p.invoice?.numero || '',
      p.invoice?.client?.entreprise || p.invoice?.client?.nom || '',
      p.montant,
      METHODE_LABEL[p.methode] || p.methode,
      p.reference || '—',
    ];
    row.getCell(1).numFmt = 'dd/mm/yyyy';
    row.getCell(4).numFmt = FORMAT_MONTANT();
    row.getCell(4).alignment = { horizontal: 'right' };
    if (i % 2 === 0) {
      row.eachCell((cell) => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRIS_CLAIR } }; });
    }
    totalPaye += p.montant || 0;
    ligneP += 1;
  });

  const totalRowP = wsPaiements.getRow(ligneP + 1);
  totalRowP.values = ['', '', `${paiements.length} paiement(s)`, totalPaye, '', ''];
  totalRowP.eachCell((cell) => { cell.font = { bold: true }; cell.border = { top: { style: 'medium', color: { argb: NOIR_ORYXA } } }; });
  totalRowP.getCell(4).numFmt = FORMAT_MONTANT();
  totalRowP.getCell(4).alignment = { horizontal: 'right' };

  wsPaiements.columns = [{ width: 14 }, { width: 16 }, { width: 26 }, { width: 15 }, { width: 14 }, { width: 20 }];

  // ===== Onglet 3 : Dépenses =====
  const Expense = require('../models/Expense');
  const expFilter = { owner: req.userId };
  if (from || to) {
    expFilter.date = {};
    if (from) expFilter.date.$gte = new Date(from);
    if (to) expFilter.date.$lte = new Date(to);
  }
  const depenses = await Expense.find(expFilter).sort({ date: 1 });
  const wsDep = workbook.addWorksheet('Dépenses', { views: [{ state: 'frozen', ySplit: 5 }] });
  wsDep.mergeCells('A1:G1');
  wsDep.getCell('A1').value = `${user.entreprise || user.nom} — Dépenses`;
  styleTitre(wsDep.getRow(1));
  wsDep.mergeCells('A2:G2');
  wsDep.getCell('A2').value = `${periode} — généré le ${new Date().toLocaleDateString('fr-FR')}`;
  wsDep.getCell('A2').font = { italic: true, size: 9.5, color: { argb: 'FF6B7280' } };
  const enteteDep = wsDep.getRow(4);
  enteteDep.values = ['Date', 'Libellé', 'Fournisseur', 'Catégorie', 'Méthode', 'Montant', 'Justificatif'];
  styleEntete(enteteDep);
  let ligneD = 5;
  let totalDepenses = 0;
  depenses.forEach((d, i) => {
    const row = wsDep.getRow(ligneD);
    row.values = [d.date ? new Date(d.date) : '', d.libelle, d.fournisseur || '', d.categorie, METHODE_LABEL[d.methode] || d.methode, d.montant, d.justificatifMime ? 'Oui' : 'Non'];
    row.getCell(1).numFmt = 'dd/mm/yyyy';
    row.getCell(6).numFmt = FORMAT_MONTANT();
    row.getCell(6).alignment = { horizontal: 'right' };
    if (i % 2 === 0) row.eachCell((cell) => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRIS_CLAIR } }; });
    totalDepenses += d.montant || 0;
    ligneD += 1;
  });
  const totalRowD = wsDep.getRow(ligneD + 1);
  totalRowD.values = ['', '', '', '', `${depenses.length} dépense(s)`, totalDepenses, ''];
  totalRowD.eachCell((cell) => { cell.font = { bold: true }; cell.border = { top: { style: 'medium', color: { argb: NOIR_ORYXA } } }; });
  totalRowD.getCell(6).numFmt = FORMAT_MONTANT();
  totalRowD.getCell(6).alignment = { horizontal: 'right' };
  wsDep.columns = [{ width: 14 }, { width: 30 }, { width: 22 }, { width: 18 }, { width: 14 }, { width: 15 }, { width: 13 }];

  // ===== Onglet 4 : Synthèse =====
  const wsSyn = workbook.addWorksheet('Synthèse');
  wsSyn.mergeCells('A1:B1');
  wsSyn.getCell('A1').value = `${user.entreprise || user.nom} — Synthèse de la période`;
  styleTitre(wsSyn.getRow(1));
  wsSyn.getCell('A2').value = periode;
  wsSyn.getCell('A2').font = { italic: true, size: 9.5, color: { argb: 'FF6B7280' } };
  const synthese = [
    ['Factures émises (nombre)', invoices.length],
    ['Total HT facturé', totalHT],
    ['TVA et taxes facturées', totalTTC - totalHT],
    ['Total TTC facturé', totalTTC],
    ['Paiements encaissés', totalPaye],
    ['Dépenses', totalDepenses],
    ['Encaissements moins dépenses', totalPaye - totalDepenses],
  ];
  synthese.forEach(([label, value], i) => {
    const row = wsSyn.getRow(4 + i);
    row.values = [label, value];
    if (i > 0) row.getCell(2).numFmt = FORMAT_MONTANT();
    row.getCell(2).alignment = { horizontal: 'right' };
    row.getCell(1).font = { bold: i === synthese.length - 1 };
  });
  wsSyn.columns = [{ width: 34 }, { width: 20 }];

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="oryxa-export-${new Date().toISOString().slice(0, 10)}.xlsx"`);
  await workbook.xlsx.write(res);
  res.end();
});
