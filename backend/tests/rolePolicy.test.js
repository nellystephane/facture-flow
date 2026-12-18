const { comptableAutorise } = require('../utils/rolePolicy');

test('le comptable peut consulter les données de gestion', () => {
  expect(comptableAutorise('GET', '/api/invoices?page=1')).toBe(true);
  expect(comptableAutorise('GET', '/api/invoices/export?from=2026-01-01')).toBe(true);
  expect(comptableAutorise('GET', '/api/expenses')).toBe(true);
  expect(comptableAutorise('GET', '/api/clients/abc/historique')).toBe(true);
});

test('le comptable ne peut rien modifier', () => {
  expect(comptableAutorise('POST', '/api/invoices')).toBe(false);
  expect(comptableAutorise('PUT', '/api/clients/abc')).toBe(false);
  expect(comptableAutorise('DELETE', '/api/expenses/abc')).toBe(false);
  expect(comptableAutorise('POST', '/api/clients/import')).toBe(false);
  expect(comptableAutorise('POST', '/api/invoices/abc/emecef/confirm')).toBe(false);
});

test('le comptable n’accède ni à l’équipe, ni aux retraits, ni à l’abonnement, ni à la config e-MECeF', () => {
  expect(comptableAutorise('GET', '/api/team')).toBe(false);
  expect(comptableAutorise('GET', '/api/payouts')).toBe(false);
  expect(comptableAutorise('GET', '/api/subscription')).toBe(false);
  expect(comptableAutorise('GET', '/api/auth/profile/emecef')).toBe(false);
});

test('le comptable peut gérer sa propre session', () => {
  expect(comptableAutorise('PUT', '/api/auth/profile/mot-de-passe')).toBe(true);
  expect(comptableAutorise('POST', '/api/auth/logout-all')).toBe(true);
  expect(comptableAutorise('DELETE', '/api/auth/sessions/123')).toBe(true);
  expect(comptableAutorise('PUT', '/api/auth/profile')).toBe(false);
});
