'use strict';

const { computeInvoiceTotals } = require('../utils/invoiceTotals');

describe('totaux dynamiques des factures normalisées', () => {
  test.each([
    [{ quantite: 2, prixUnitaire: 1000, taxRate: 0, taxSpecific: 0 }, 2000],
    [{ quantite: 3, prixUnitaire: 1000, taxRate: 18, taxSpecific: 0 }, 3540],
    [{ quantite: 4, prixUnitaire: 1250, taxRate: 10, taxSpecific: 25 }, 5525],
  ])('calcule à partir des données de chaque ligne', (item, expected) => {
    const totals = computeInvoiceTotals({
      modeFacturation: 'normalisee',
      devise: 'XOF',
      remise: 0,
      items: [item],
      fiscalisation: { status: 'non_emise' },
    });
    expect(totals.totalTTC).toBe(expected);
  });

  test('additionne plusieurs lignes avec leurs taux et taxes spécifiques', () => {
    const totals = computeInvoiceTotals({
      modeFacturation: 'normalisee',
      devise: 'XOF',
      remise: 0,
      items: [
        { quantite: 2, prixUnitaire: 1000, taxRate: 0, taxSpecific: 0 },
        { quantite: 3, prixUnitaire: 1000, taxRate: 18, taxSpecific: 0 },
      ],
      fiscalisation: { status: 'non_emise' },
    });
    expect(totals.totalTTC).toBe(5540);
  });
});
