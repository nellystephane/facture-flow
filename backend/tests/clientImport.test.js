const { analyseClientRows } = require('../utils/clientImport');

test('importe des clients valides et signale les lignes à problème', () => {
  const rows = [
    { nom: 'Awa Koffi', email: 'AWA@Mail.com', telephone: '97 00 00 01', ifu: '9999900000002' },
    { nom: '', entreprise: 'SOBEBRA SA' },
    { nom: '', entreprise: '' , email: '' },
    { nom: 'Jean', ifu: '123', email: 'pas-un-email' },
  ];
  const r = analyseClientRows(rows, []);
  expect(r.toCreate.length).toBe(3);
  expect(r.toCreate[0].email).toBe('awa@mail.com');
  expect(r.toCreate[1].nom).toBe('SOBEBRA SA');
  expect(r.vides).toBe(1);
  expect(r.avertissements.length).toBe(2);
  expect(r.toCreate[2].ifu).toBe('');
});

test('refuse une ligne sans nom ni entreprise mais avec d’autres données', () => {
  const r = analyseClientRows([{ telephone: '97000001' }], []);
  expect(r.toCreate.length).toBe(0);
  expect(r.erreurs.length).toBe(1);
  expect(r.erreurs[0].ligne).toBe(2);
});

test('détecte les doublons avec les clients existants et dans le fichier', () => {
  const existing = [{ nom: 'Awa Koffi', email: 'awa@mail.com', telephone: '', ifu: '' }];
  const rows = [
    { nom: 'Awa K.', email: 'awa@mail.com' },
    { nom: 'Paul', telephone: '+229 97 00 00 01' },
    { nom: 'Paul bis', telephone: '97000001' },
    { nom: 'Marie' },
    { nom: 'marie' },
  ];
  const r = analyseClientRows(rows, existing);
  expect(r.toCreate.length).toBe(2);
  expect(r.doublons.length).toBe(3);
  expect(r.doublons[0].raison).toBe('Déjà présent dans vos clients.');
});

test('respecte la limite de clients du plan', () => {
  const rows = [{ nom: 'A' }, { nom: 'B' }, { nom: 'C' }];
  const r = analyseClientRows(rows, [], { capacity: 2 });
  expect(r.toCreate.length).toBe(2);
  expect(r.ignoresLimite).toBe(1);
});
