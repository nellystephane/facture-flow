const { z, objectId, optionalText, positiveNumber, optionalIsoDate } = require('./common');

const METHODES = ['especes', 'mtn_money', 'moov_money', 'carte', 'virement', 'autre'];

const createPaymentSchema = z.object({
  invoice: objectId('La facture'),
  montant: positiveNumber('Le montant'),
  methode: z.enum(METHODES).optional().default('especes'),
  date: optionalIsoDate,
  reference: optionalText(200),
  note: optionalText(1000),
}).strip();

// Rapprochement d'un relevé : analyse (aucune écriture) puis confirmation ligne par ligne.
const analyseReleveSchema = z.object({
  lignes: z.array(z.object({
    date: z.string().trim().max(40).optional().default(''),
    libelle: z.string().trim().max(300).optional().default(''),
    montant: positiveNumber('Le montant'),
    reference: optionalText(100),
  })).min(1, 'Le relevé ne contient aucune ligne.').max(500, 'Maximum 500 lignes par rapprochement.'),
}).strip();

const confirmerReleveSchema = z.object({
  rapprochements: z.array(z.object({
    invoice: objectId('La facture'),
    montant: positiveNumber('Le montant'),
    methode: z.enum(METHODES).optional().default('virement'),
    date: optionalIsoDate,
    libelle: optionalText(300),
    key: z.string().regex(/^[a-f0-9]{16}$/, 'Ligne de relevé invalide.'),
  })).min(1, 'Aucun rapprochement à enregistrer.').max(200, 'Maximum 200 rapprochements à la fois.'),
}).strip();

module.exports = { createPaymentSchema, analyseReleveSchema, confirmerReleveSchema };
