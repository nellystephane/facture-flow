const { releveKey, scoreCandidates, classify } = require('../utils/reconciliation');

const factures = [
  { id: 'a', numero: 'F-2026-014', reste: 245000, client: { nom: 'Kossi Agbo', entreprise: '' } },
  { id: 'b', numero: 'F-2026-015', reste: 245000, client: { nom: 'Awa Koffi', entreprise: 'SOBEBRA SA' } },
  { id: 'c', numero: 'F-2026-016', reste: 50000, client: { nom: 'Paul Dossou', entreprise: '' } },
];

test('propose la facture dont le montant et le nom du client correspondent', () => {
  const c = scoreCandidates({ montant: 245000, libelle: 'Paiement recu de KOSSI AGBO', reference: '' }, factures);
  expect(c[0].invoice).toBe('a');
  expect(classify(c)).toBe('propose');
});

test('reconnait le numéro de facture dans le libellé', () => {
  const c = scoreCandidates({ montant: 245000, libelle: 'Facture F-2026-015 merci', reference: '' }, factures);
  expect(c[0].invoice).toBe('b');
  expect(classify(c)).toBe('propose');
});

test('demande une vérification quand deux factures ont le même montant sans autre indice', () => {
  const c = scoreCandidates({ montant: 245000, libelle: 'Transfert MTN 97000001', reference: '' }, factures);
  expect(c.length).toBe(2);
  expect(classify(c)).toBe('a_verifier');
});

test('ne propose jamais une facture dont le reste est inférieur au montant reçu', () => {
  const c = scoreCandidates({ montant: 300000, libelle: 'Kossi Agbo F-2026-014', reference: '' }, factures);
  expect(c.length).toBe(0);
  expect(classify(c)).toBe('aucune');
});

test('la clé d’une ligne de relevé est stable et distingue deux lignes différentes', () => {
  const l = { date: '2026-12-01', montant: 5000, libelle: 'Paiement  de Awa', reference: 'TX1' };
  expect(releveKey(l)).toBe(releveKey({ ...l, libelle: 'paiement de awa' }));
  expect(releveKey(l) === releveKey({ ...l, montant: 5001 })).toBe(false);
});
