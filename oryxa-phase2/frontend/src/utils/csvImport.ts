// Lecture d'un tableau CSV / TSV / collé depuis Excel, et reconnaissance des colonnes clients.
export const CLIENT_FIELDS = ['nom', 'entreprise', 'ifu', 'email', 'telephone', 'whatsapp', 'adresse', 'notes'] as const;
export type ClientField = typeof CLIENT_FIELDS[number];

export function parseDelimited(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const delimiter = [';', '\t', ','].map((d) => ({ d, n: firstLine.split(d).length })).sort((a, b) => b.n - a.n)[0].d;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 1; } else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); cell = ''; rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

const SYNONYMS: Record<ClientField, string[]> = {
  nom: ['nom', 'nomcomplet', 'name', 'client', 'contact', 'nomduclient', 'nomprenom', 'prenomnom'],
  entreprise: ['entreprise', 'societe', 'raisonsociale', 'company', 'organisation', 'structure'],
  ifu: ['ifu', 'numeroifu', 'nifu', 'identifiantfiscal'],
  email: ['email', 'mail', 'courriel', 'adresseemail', 'adressemail'],
  telephone: ['telephone', 'tel', 'phone', 'mobile', 'portable', 'numerodetelephone', 'contacttelephone'],
  whatsapp: ['whatsapp', 'wa', 'numerowhatsapp'],
  adresse: ['adresse', 'address', 'localisation', 'ville', 'quartier'],
  notes: ['notes', 'note', 'remarque', 'remarques', 'commentaire', 'commentaires'],
};

// Renvoie, pour chaque colonne du fichier, le champ Oryxa correspondant (ou null si non reconnue).
export function mapHeaders(headers: string[]): (ClientField | null)[] {
  const used = new Set<ClientField>();
  return headers.map((h) => {
    const key = normalize(h);
    const field = CLIENT_FIELDS.find((f) => !used.has(f) && SYNONYMS[f].includes(key)) || null;
    if (field) used.add(field);
    return field;
  });
}

export function rowToClient(row: string[], mapping: (ClientField | null)[]): Record<string, string> {
  const out: Record<string, string> = {};
  mapping.forEach((field, i) => { if (field) out[field] = (row[i] ?? '').trim(); });
  return out;
}

export const IMPORT_TEMPLATE = `${CLIENT_FIELDS.join(';')}\nAwa Koffi;;;awa@example.com;97000001;97000001;Cotonou;Cliente fidèle\nSOBEBRA SA;SOBEBRA SA;9999900000002;contact@sobebra.example;21000000;;Cotonou;\n`;
