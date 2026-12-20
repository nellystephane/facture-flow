const { z, objectId, optionalText, nonNegativeNumber, positiveNumber, optionalIsoDate } = require('./common');

const itemSchema = z.object({
  description: z.string().trim().min(1, 'La description est requise.').max(500),
  quantite: positiveNumber('La quantité'),
  prixUnitaire: nonNegativeNumber('Le prix unitaire'),
  taxGroup: z.enum(['A', 'B', 'C', 'D', 'E', 'F']).nullable().optional(),
  // Taux DGI du groupe fiscal de la ligne. Sans ce champ, Zod le supprimait (.strip()).
  taxRate: z.preprocess(
    (val) => (val === null || val === '' ? undefined : val),
    z.coerce.number({ invalid_type_error: 'Le taux fiscal doit être un nombre.' }).min(0, 'Le taux fiscal ne peut pas être négatif.').max(100, 'Le taux fiscal ne peut pas dépasser 100%.').optional()
  ),
  taxSpecific: nonNegativeNumber('La taxe spécifique').optional().default(0),
  originalPrice: positiveNumber('Le prix d’origine').nullable().optional(),
  priceModification: optionalText(100),
  service: objectId('Le produit').nullable().optional(),
}).strip();

// Le statut d'une facture reflète des actions réelles (envoi effectif de
// l'email, ouverture par le client, paiement reçu, retard détecté
// automatiquement) — jamais une valeur choisie librement par le client de
// l'API. La seule transition manuelle légitime est l'annulation, avec
// confirmation explicite côté interface (voir InvoiceDetail.tsx).
const invoiceBase = {
  client: objectId('Le client'),
  objet: optionalText(300),
  dateEmission: optionalIsoDate,
  dateEcheance: optionalIsoDate,
  items: z.array(itemSchema).min(1, 'Au moins un article est requis.'),
  // Mode choisi dans le formulaire. Sans ce champ, Zod le supprimait et la facture
  // normalisée était enregistrée comme commerciale (défaut du modèle).
  modeFacturation: z.enum(['commerciale', 'normalisee']).optional(),
  // Acheteur tel qu'il sera transmis à la DGI (nom exact + IFU de 13 chiffres si connu).
  fiscalClient: z.object({
    nom: z.string().trim().max(150).optional().default(''),
    ifu: z.string().trim().regex(/^\d{13}$/, 'L’IFU du client doit comporter exactement 13 chiffres.').or(z.literal('')).optional().default(''),
    adresse: z.string().trim().max(200).optional().default(''),
    contact: z.string().trim().max(50).optional().default(''),
  }).optional(),
  remise: nonNegativeNumber('La remise').optional().default(0),
  tva: nonNegativeNumber('La TVA').max(100, 'La TVA ne peut pas dépasser 100%.').optional().default(0),
  notes: optionalText(2000),
  devise: z.string().trim().max(10).optional(),
  tauxChange: z.coerce.number().positive('Le taux de change doit être positif.').optional(),
  fraisSupportesPar: z.enum(['utilisateur', 'client']).optional(),
  template: z.enum(['classique', 'moderne', 'minimal', 'atelier', 'horizon', 'prestige', 'corporate', 'signature', 'noir', 'savane', 'ocean', 'terracotta', 'safran']).optional(),
};

const createInvoiceSchema = z.object(invoiceBase).strip();
const updateInvoiceSchema = z.object(invoiceBase).partial().strip();
const patchInvoiceStatusSchema = z.object({
  statut: z.literal('annulee', { errorMap: () => ({ message: "Seule l'annulation peut être déclenchée manuellement." }) }),
}).strip();

const venteRapideSchema = z.object({
  items: z.array(itemSchema).min(1, 'Au moins un article est requis.'),
  methode: z.enum(['especes', 'mtn_money', 'moov_money', 'carte', 'virement', 'autre']).optional(),
  client: objectId('Le client').optional(),
  remise: nonNegativeNumber('La remise').optional().default(0),
  tva: nonNegativeNumber('La TVA').max(100).optional().default(0),
}).strip();

module.exports = { createInvoiceSchema, updateInvoiceSchema, patchInvoiceStatusSchema, venteRapideSchema };
