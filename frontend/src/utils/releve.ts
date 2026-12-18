// Lecture d'un relevé (Mobile Money ou banque) : colonnes, montants, dates.
import { parseDelimited } from './csvImport';

export interface LigneReleve { date: string; libelle: string; montant: number; reference: string }

const normalize = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const SYN: Record<'date' | 'libelle' | 'montant' | 'reference', string[]> = {
  date: ['date', 'jour', 'datetransaction', 'datedoperation', 'dateoperation', 'datevaleur'],
  libelle: ['libelle', 'description', 'details', 'detail', 'motif', 'message', 'expediteur', 'nomexpediteur', 'from', 'de', 'operation', 'intitule'],
  montant: ['montant', 'credit', 'amount', 'somme', 'montantcredit', 'creditxof', 'entree'],
  reference: ['reference', 'ref', 'idtransaction', 'transactionid', 'numerotransaction', 'idtrans', 'numero'],
};

/** « 1 234,50 », « 1,234.50 », « 245 000 FCFA » → nombre. Renvoie NaN si illisible. */
export function parseAmount(raw: string): number {
  let s = String(raw ?? '').replace(/\u00a0|\u202f/g, ' ').replace(/(fcfa|xof|f\s*cfa|cfa)/gi, '').trim();
  if (!s) return NaN;
  const negative = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  if (!/\d/.test(s)) return NaN;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  const decSep = lastComma > lastDot ? ',' : lastDot > lastComma ? '.' : '';
  if (decSep) {
    const idx = s.lastIndexOf(decSep);
    const decimals = s.length - idx - 1;
    // « 12.500 » ou « 12,500 » = milliers ; « 12,5 » ou « 12.50 » = décimales
    s = decimals === 3 ? s.replace(/[.,]/g, '') : `${s.slice(0, idx).replace(/[.,]/g, '')}.${s.slice(idx + 1)}`;
  }
  const n = Number(s);
  return Number.isFinite(n) ? (negative ? -n : n) : NaN;
}

/** Normalise une date « 01/12/2026 », « 2026-12-01 » ou « 01-12-26 » en AAAA-MM-JJ (vide si illisible). */
export function parseDateFr(raw: string): string {
  const s = String(raw ?? '').trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})/.exec(s);
  if (!m) return '';
  const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${yyyy}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

export function lignesFromText(text: string): { lignes: LigneReleve[]; ignorees: number; colonnes: Record<string, string> } {
  const table = parseDelimited(text);
  const headers = table[0] || [];
  const idx: Partial<Record<keyof typeof SYN, number>> = {};
  headers.forEach((h, i) => {
    const key = normalize(h);
    (Object.keys(SYN) as (keyof typeof SYN)[]).forEach((f) => { if (idx[f] === undefined && SYN[f].includes(key)) idx[f] = i; });
  });
  const colonnes: Record<string, string> = {};
  (Object.keys(idx) as (keyof typeof SYN)[]).forEach((f) => { colonnes[f] = headers[idx[f] as number]; });
  const lignes: LigneReleve[] = [];
  let ignorees = 0;
  if (idx.montant === undefined) return { lignes, ignorees: table.length - 1, colonnes };
  table.slice(1).forEach((row) => {
    const montant = parseAmount(row[idx.montant as number] ?? '');
    if (!Number.isFinite(montant) || montant <= 0) { ignorees += 1; return; } // débits, lignes vides, totaux
    lignes.push({
      date: idx.date !== undefined ? parseDateFr(row[idx.date] ?? '') : '',
      libelle: idx.libelle !== undefined ? (row[idx.libelle] ?? '').trim().slice(0, 300) : '',
      montant: Math.round(montant),
      reference: idx.reference !== undefined ? (row[idx.reference] ?? '').trim().slice(0, 100) : '',
    });
  });
  return { lignes, ignorees, colonnes };
}
