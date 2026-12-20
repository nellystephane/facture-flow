const { z, optionalText, optionalEmail } = require('./common');

const clientBase = {
  nom: z.string().trim().min(1, 'Le nom du client est requis.').max(200),
  entreprise: optionalText(200),
  ifu: z.string().trim().regex(/^\d{13}$/, 'L’IFU du client doit comporter exactement 13 chiffres.').or(z.literal('')).optional(),
  email: optionalEmail,
  telephone: optionalText(30),
  whatsapp: optionalText(30),
  adresse: optionalText(300),
  notes: optionalText(2000),
};

// .partial() sur update : chaque champ redevient optionnel (mise à jour
// partielle), mais garde les mêmes règles de format quand il est fourni.
const createClientSchema = z.object(clientBase).strip();
const updateClientSchema = z.object(clientBase).partial().strip();

// Import en masse : les lignes sont contrôlées une à une côté serveur (rapport détaillé), pas rejetées en bloc.
const importClientsSchema = z.object({
  rows: z.array(z.record(z.any())).min(1, 'Le fichier ne contient aucune ligne.').max(500, 'Maximum 500 lignes par import.'),
  dryRun: z.boolean().optional(),
}).strip();

module.exports = { createClientSchema, updateClientSchema, importClientsSchema };
