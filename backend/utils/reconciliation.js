// Rapprochement d'un relevé (Mobile Money ou banque) avec les factures à encaisser.
// Fonctions pures : aucune écriture ici, l'utilisateur confirme chaque rapprochement.
const crypto = require('crypto');

const norm = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const compact = (value) => norm(value).replace(/ /g, '');
const STOP = new Set(['sarl', 'sas', 'sau', 'ets', 'mme', 'madame', 'monsieur', 'societe', 'etablissements', 'des', 'les', 'and']);

// Clé stable d'une ligne de relevé : sert à ne jamais enregistrer deux fois la même ligne.
function releveKey({ date, montant, libelle, reference }) {
  const raw = [String(date || ''), Math.round(Number(montant) || 0), norm(libelle), String(reference || '').trim()].join('|');
  return crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16);
}

function nameTokens(client) {
  const raw = [client?.entreprise, client?.nom].filter(Boolean).join(' ');
  return [...new Set(norm(raw).split(' ').filter((t) => t.length >= 3 && !STOP.has(t)))];
}

// `invoices` : [{ id, numero, reste, client: { nom, entreprise } }] — uniquement des factures avec un reste à payer.
function scoreCandidates(ligne, invoices) {
  const text = norm(`${ligne.libelle || ''} ${ligne.reference || ''}`);
  const words = new Set(text.split(' '));
  const textCompact = text.replace(/ /g, '');
  const out = [];
  invoices.forEach((inv) => {
    if (ligne.montant > inv.reste + 0.5) return; // un paiement ne peut pas dépasser le reste dû
    let score = 0;
    const raisons = [];
    const numero = compact(inv.numero);
    if (numero.length >= 4 && textCompact.includes(numero)) { score += 60; raisons.push('Numéro de facture dans le libellé'); }
    if (Math.abs(ligne.montant - inv.reste) <= 0.5) { score += 40; raisons.push('Montant égal au reste à payer'); }
    else raisons.push('Paiement partiel');
    const hits = nameTokens(inv.client).filter((t) => words.has(t));
    if (hits.length) { score += Math.min(30, 15 * hits.length); raisons.push('Nom du client dans le libellé'); }
    if (score >= 30 || (score >= 15 && hits.length)) out.push({ invoice: inv.id, numero: inv.numero, reste: inv.reste, client: inv.client?.entreprise || inv.client?.nom || '', score, raisons });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, 5);
}

// propose : une seule bonne piste ; a_verifier : à choisir par l'utilisateur ; aucune : pas de facture plausible.
function classify(candidates) {
  if (!candidates.length) return 'aucune';
  const [best, second] = candidates;
  if (best.score >= 70 && (!second || best.score - second.score >= 20)) return 'propose';
  return 'a_verifier';
}

module.exports = { releveKey, scoreCandidates, classify, norm };
