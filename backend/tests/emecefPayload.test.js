const { _buildPayloadForTests: buildPayload } = require('../controllers/fiscalisationController');

const base = () => ({
  invoice: {
    statut: 'brouillon', remise: 0, tva: 18,
    items: [{ description: 'Article test', quantite: 1, prixUnitaire: 1000 }],
    totalTTC: 1180,
  },
  client: { nom: 'Client test', telephone: '97000000' },
  config: { ifu: '0202689292011', operatorName: 'Opérateur test' },
  taxGroup: 'B', paymentType: 'ESPECES', priceBasis: 'HT',
  taxGroupRates: { a: 0, b: 18, c: 0, d: 18, e: 0, f: 0, aibA: 1, aibB: 5 },
});

test('prépare une facture de vente simple avec prix TTC transmis à la DGI', () => {
  const result = buildPayload(base());
  expect(result.expectedTotal).toBe(1180);
  expect(result.payload.ifu).toBe('0202689292011');
  expect(result.payload.type).toBe('FV');
  expect(result.payload.items[0]).toEqual({ name: 'Article test', price: 1180, quantity: 1, taxGroup: 'B' });
  expect(result.payload.operator.name).toBe('Opérateur test');
  expect(result.payload.payment).toEqual([{ name: 'ESPECES', amount: 1180 }]);
});

test('bloque les remises globales non prises en charge', () => {
  const input = base(); input.invoice.remise = 100;
  expect(() => buildPayload(input)).toThrow(/remise globale/);
});

test('bloque un total commercial incompatible avec le groupe fiscal choisi', () => {
  const input = base(); input.invoice.tva = 5; input.invoice.totalTTC = 1050;
  expect(() => buildPayload(input)).toThrow(/ne correspond pas au total TTC Oryxa/);
});

test('bloque un IFU vendeur mal formé', () => {
  const input = base(); input.config.ifu = '123';
  expect(() => buildPayload(input)).toThrow(/13 chiffres/);
});

test('accepte le mode de paiement CREDIT documenté par la DGI', () => {
  const input = base(); input.paymentType = 'CREDIT';
  const result = buildPayload(input);
  expect(result.payload.payment).toEqual([{ name: 'CREDIT', amount: 1180 }]);
});

test('refuse la base TTC tant que le modèle Oryxa calcule la TVA sur les prix saisis', () => {
  const input = base(); input.priceBasis = 'TTC';
  expect(() => buildPayload(input)).toThrow(/mode TTC n’est pas pris en charge/);
});

test('refuse une quantité nulle ou négative', () => {
  const input = base(); input.invoice.items[0].quantite = 0;
  expect(() => buildPayload(input)).toThrow(/quantité.*invalide/);
});

test('refuse un article sans libellé', () => {
  const input = base(); input.invoice.items[0].description = '   ';
  expect(() => buildPayload(input)).toThrow(/n’a pas de libellé/);
});

test('bloque les totaux Oryxa/DGI incompatibles avant tout appel de création', () => {
  const input = base(); input.invoice.totalTTC = 1250;
  expect(() => buildPayload(input)).toThrow(/ne correspond pas au total TTC Oryxa/);
});


test('prépare une facture de vente à l’exportation', () => {
  const input = base(); input.invoiceType = 'EV';
  const result = buildPayload(input);
  expect(result.payload.type).toBe('EV');
  expect(result.payload.reference).toBeUndefined();
});

test('refuse un avoir sans référence MECeF/DGI originale', () => {
  const input = base(); input.invoiceType = 'FA';
  expect(() => buildPayload(input)).toThrow(/référence.*24 caractères/);
});

test('prépare un avoir avec référence normalisée et AIB', () => {
  const input = base(); input.invoiceType = 'FA'; input.reference = 'ABCDABCDABCDABCDABCDABCD'; input.aib = 'A';
  const result = buildPayload(input);
  expect(result.payload.type).toBe('FA');
  expect(result.payload.reference).toBe('ABCDABCDABCDABCDABCDABCD');
  expect(result.payload.aib).toBe('A');
});

test('inclut une taxe spécifique au niveau de la ligne et dans le total attendu (TVA comprise)', () => {
  const input = base(); input.invoice.items[0].taxSpecific = 50; input.invoice.totalTTC = 1239;
  const result = buildPayload(input);
  expect(result.payload.items[0].taxSpecific).toBe(50);
  expect(result.expectedTotal).toBe(1239);
});

test('refuse un type de facture inconnu', () => {
  const input = base(); input.invoiceType = 'XX';
  expect(() => buildPayload(input)).toThrow(/type de facture reconnu/);
});

test('calcule un total de référence distinct pour des lignes exonérées et taxables', () => {
  const input = base();
  input.invoice.items.push({ description: 'Article exonéré', quantite: 1, prixUnitaire: 1000, taxGroup: 'A' });
  input.invoice.totalTTC = 2180;
  const result = buildPayload(input);
  expect(result.payload.items.map((item) => item.taxGroup)).toEqual(['B', 'A']);
  expect(result.expectedTotal).toBe(2180);
});

test('transmet une taxe spécifique et un groupe fiscal explicite par ligne', () => {
  const input = base();
  input.invoice.items[0].taxGroup = 'A';
  input.invoice.items[0].taxSpecific = 75;
  input.invoice.totalTTC = 1075;
  const result = buildPayload(input);
  expect(result.payload.items[0]).toMatchObject({ taxGroup: 'A', price: 1000, taxSpecific: 75 });
  expect(result.expectedTotal).toBe(1075);
});

test('bloque un groupe fiscal mixte si le total commercial ne correspond pas au total fiscal par ligne', () => {
  const input = base();
  input.invoice.items.push({ description: 'Article exonéré', quantite: 1, prixUnitaire: 1000, taxGroup: 'A' });
  expect(() => buildPayload(input)).toThrow(/ne correspond pas au total TTC Oryxa/);
});

test('bloque une taxe spécifique si elle crée un écart avec le total commercial', () => {
  const input = base();
  input.invoice.items[0].taxSpecific = 50;
  expect(() => buildPayload(input)).toThrow(/ne correspond pas au total TTC Oryxa/);
});

test('exige une justification lorsqu’un prix d’origine est transmis', () => {
  const input = base();
  input.invoice.items[0].originalPrice = 1200;
  expect(() => buildPayload(input)).toThrow(/justification de modification/);
});


test('test 3 : transmet deux groupes fiscaux A et B avec total TTC 5 540 FCFA', () => {
  const input = base();
  input.invoice.items = [
    { description: 'Article exonéré', quantite: 2, prixUnitaire: 1000, taxGroup: 'A', taxSpecific: 0 },
    { description: 'Article taxable', quantite: 3, prixUnitaire: 1000, taxGroup: 'B', taxSpecific: 0 },
  ];
  input.invoice.totalTTC = 5540;
  const result = buildPayload(input);
  expect(result.payload.items).toEqual([
    { name: 'Article exonéré', price: 1000, quantity: 2, taxGroup: 'A' },
    { name: 'Article taxable', price: 1180, quantity: 3, taxGroup: 'B' },
  ]);
  expect(result.expectedTotal).toBe(5540);
});

test('la TVA du groupe B n’est pas envoyée comme taxe spécifique', () => {
  const input = base();
  input.invoice.items = [{ description: 'Article taxable', quantite: 3, prixUnitaire: 1000, taxGroup: 'B', taxSpecific: 0 }];
  input.invoice.totalTTC = 3540;
  const result = buildPayload(input);
  expect(result.payload.items[0].taxSpecific).toBeUndefined();
  expect(result.expectedTotal).toBe(3540);
});

test('test 3 : le total normalisé Oryxa reste à 5 540 FCFA avant confirmation DGI', () => {
  const { computeInvoiceTotals } = require('../utils/invoiceTotals');
  const invoice = {
    modeFacturation: 'normalisee', devise: 'XOF', remise: 0,
    items: [
      { description: 'Article exonéré', quantite: 2, prixUnitaire: 1000, taxGroup: 'A', taxRate: 0, taxSpecific: 0 },
      { description: 'Article taxable', quantite: 3, prixUnitaire: 1000, taxGroup: 'B', taxRate: 18, taxSpecific: 0 },
    ],
  };
  const totals = computeInvoiceTotals(invoice);
  expect(totals.totalHT).toBe(5000);
  expect(totals.montantTva).toBe(540);
  expect(totals.totalTTC).toBe(5540);
  expect(totals.totalDu).toBe(5540);
});


test('test 05 : transmet le nom et l’IFU du client sur une FV mixte A/B', () => {
  const input = base();
  input.invoice.items = [
    { description: 'Article A exonéré', quantite: 2, prixUnitaire: 1000, taxGroup: 'A', taxSpecific: 0 },
    { description: 'Article B taxable', quantite: 3, prixUnitaire: 1000, taxGroup: 'B', taxSpecific: 0 },
  ];
  input.invoice.totalTTC = 5540;
  input.client = { nom: 'CLIENT TEST DGI', ifu: '1234567890123' };
  const result = buildPayload(input);
  expect(result.payload.type).toBe('FV');
  expect(result.payload.client).toEqual({ ifu: '1234567890123', name: 'CLIENT TEST DGI' });
  expect(result.expectedTotal).toBe(5540);
});

test('refuse un IFU acheteur renseigné mais invalide', () => {
  const input = base();
  input.client.ifu = '12345';
  expect(() => buildPayload(input)).toThrow(/IFU du client.*13 chiffres/);
});

test('bloque le groupe F (réservé), non déclaré dans l’auto-déclaration', () => {
  const input = base(); input.invoice.items[0].taxGroup = 'F'; input.taxGroup = 'F'; input.invoice.totalTTC = 1000;
  expect(() => buildPayload(input)).toThrow(/groupe fiscal F/);
});

test('transmet à la DGI le nom exact et l’IFU saisis sur la facture (test 05)', () => {
  const input = base();
  input.invoice.fiscalClient = { nom: 'SUPERMARCHE SARL', ifu: '9999900000002' };
  input.client = { nom: 'Contact interne', ifu: '', telephone: '97000000' };
  const { payload } = buildPayload(input);
  expect(payload.client.name).toBe('SUPERMARCHE SARL');
  expect(payload.client.ifu).toBe('9999900000002');
  expect(payload.client.contact).toBe('97000000');
});

test('refuse un IFU client invalide saisi sur la facture', () => {
  const input = base();
  input.invoice.fiscalClient = { nom: 'X', ifu: '123' };
  expect(() => buildPayload(input)).toThrow(/13 chiffres/);
});
