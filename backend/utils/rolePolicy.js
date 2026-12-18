// Rôle « comptable » : lecture seule sur les données de gestion, jamais d'accès aux réglages sensibles.
const READ_PREFIXES = ['/api/invoices', '/api/payments', '/api/expenses', '/api/clients', '/api/quotes', '/api/stats', '/api/analytics', '/api/services', '/api/recurring', '/api/auth'];
const SELF_SERVICE_WRITES = [
  ['PUT', /^\/api\/auth\/profile\/mot-de-passe$/],
  ['POST', /^\/api\/auth\/logout-all$/],
  ['POST', /^\/api\/auth\/sessions\/logout-autres$/],
  ['DELETE', /^\/api\/auth\/sessions\/[^/]+$/],
];

function comptableAutorise(method, url) {
  const path = String(url || '').split('?')[0].replace(/\/+$/, '');
  const verb = String(method || '').toUpperCase();
  if (SELF_SERVICE_WRITES.some(([m, re]) => m === verb && re.test(path))) return true;
  if (verb !== 'GET' && verb !== 'HEAD') return false;
  if (/^\/api\/auth\/profile\/emecef/.test(path)) return false;
  return READ_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

module.exports = { comptableAutorise };
