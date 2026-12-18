// Analyse d'un import de clients (CSV / Excel collé) : normalisation, contrôle de qualité,
// détection des doublons et respect de la limite du plan. Sans accès base : testable seul.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX = { nom: 200, entreprise: 200, telephone: 30, whatsapp: 30, adresse: 300, notes: 2000 };

const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const digits = (value) => String(value ?? '').replace(/\D/g, '');

function normalizeRow(raw) {
  const warnings = [];
  const nom = text(raw.nom, MAX.nom);
  const entreprise = text(raw.entreprise, MAX.entreprise);
  let ifu = digits(raw.ifu);
  if (raw.ifu && String(raw.ifu).trim() && ifu.length !== 13) {
    warnings.push('IFU ignoré : il doit comporter exactement 13 chiffres.');
    ifu = '';
  }
  let email = text(raw.email, 254).toLowerCase();
  if (email && !EMAIL_RE.test(email)) {
    warnings.push('Adresse e-mail ignorée : format invalide.');
    email = '';
  }
  const client = {
    nom: nom || entreprise,
    entreprise,
    ifu,
    email,
    telephone: text(raw.telephone, MAX.telephone),
    whatsapp: text(raw.whatsapp, MAX.whatsapp),
    adresse: text(raw.adresse, MAX.adresse),
    notes: text(raw.notes, MAX.notes),
  };
  const empty = !Object.values(client).some(Boolean);
  return { client, warnings, empty };
}

// Clés d'identité : on préfère les identifiants forts (e-mail, IFU, téléphone), le nom seul en dernier recours.
function identityKeys(c) {
  const keys = [];
  if (c.email) keys.push(`e:${c.email}`);
  if (c.ifu) keys.push(`i:${c.ifu}`);
  [c.telephone, c.whatsapp].forEach((p) => { const d = digits(p); if (d.length >= 8) keys.push(`t:${d.slice(-8)}`); });
  if (!keys.length) keys.push(`n:${String(c.nom).toLowerCase()}|${String(c.entreprise || '').toLowerCase()}`);
  return keys;
}

function analyseClientRows(rows, existingClients = [], { capacity = null } = {}) {
  const seen = new Map();
  existingClients.forEach((c) => identityKeys({ ...c, nom: c.nom || '', entreprise: c.entreprise || '' }).forEach((k) => seen.set(k, 'existant')));
  // Un client existant sans identifiant fort peut aussi être reconnu par son nom.
  existingClients.forEach((c) => seen.set(`n:${String(c.nom || '').toLowerCase()}|${String(c.entreprise || '').toLowerCase()}`, 'existant'));

  const result = { toCreate: [], doublons: [], erreurs: [], avertissements: [], ignoresLimite: 0, vides: 0 };
  rows.forEach((raw, index) => {
    const ligne = index + 2; // la ligne 1 du fichier contient les en-têtes
    const { client, warnings, empty } = normalizeRow(raw || {});
    if (empty) { result.vides += 1; return; }
    if (!client.nom) { result.erreurs.push({ ligne, message: 'Nom ou entreprise manquant.' }); return; }
    const keys = identityKeys(client);
    const hit = keys.find((k) => seen.has(k));
    if (hit) {
      result.doublons.push({ ligne, nom: client.nom, raison: seen.get(hit) === 'existant' ? 'Déjà présent dans vos clients.' : 'Déjà présent plus haut dans le fichier.' });
      return;
    }
    if (capacity !== null && result.toCreate.length >= capacity) { result.ignoresLimite += 1; return; }
    keys.forEach((k) => seen.set(k, 'fichier'));
    seen.set(`n:${client.nom.toLowerCase()}|${client.entreprise.toLowerCase()}`, 'fichier');
    warnings.forEach((message) => result.avertissements.push({ ligne, nom: client.nom, message }));
    result.toCreate.push(client);
  });
  return result;
}

module.exports = { analyseClientRows, normalizeRow, identityKeys };
