import { useMemo, useState } from 'react';
import { Upload, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import Modal from './ui/Modal';
import { importClients, type ClientImportReport } from '../api/clients';
import { parseDelimited, mapHeaders, rowToClient, IMPORT_TEMPLATE } from '../utils/csvImport';
import { apiError } from '../utils/format';

const MAX_ROWS = 500;

export default function ClientImportModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [report, setReport] = useState<ClientImportReport | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const parsed = useMemo(() => {
    if (!text.trim()) return null;
    const table = parseDelimited(text);
    const mapping = mapHeaders(table[0] || []);
    const rows = table.slice(1).map((r) => rowToClient(r, mapping));
    return { headers: table[0] || [], mapping, rows };
  }, [text]);

  const reset = () => { setText(''); setReport(null); setChecked(false); setError(''); };
  const close = () => { reset(); onClose(); };

  const onFile = async (file?: File) => {
    if (!file) return;
    setReport(null); setChecked(false); setError('');
    setText(await file.text());
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF' + IMPORT_TEMPLATE], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'modele-import-clients.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const validationProblem = !parsed ? '' : !parsed.mapping.some((f) => f === 'nom' || f === 'entreprise')
    ? 'Aucune colonne « nom » ou « entreprise » reconnue. La première ligne doit contenir les en-têtes (voir le modèle).'
    : parsed.rows.length === 0 ? 'Le fichier ne contient que les en-têtes.'
    : parsed.rows.length > MAX_ROWS ? `Maximum ${MAX_ROWS} lignes par import : découpez votre fichier.` : '';

  const run = async (dryRun: boolean) => {
    if (!parsed || validationProblem) return;
    setBusy(true); setError('');
    try {
      const res = await importClients(parsed.rows, dryRun);
      setReport(res.data);
      if (dryRun) setChecked(true); else onDone();
    } catch (err) {
      setError(apiError(err));
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={close} title="Importer des clients" size="lg">
      {report && !report.dryRun ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={20} className="shrink-0" /><p><strong>{report.crees}</strong> client(s) importé(s).</p></div>
          <ImportReportView report={report} />
          <button className="btn-primary w-full justify-center" onClick={close}>Terminer</button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">Collez vos clients depuis Excel (avec la ligne d’en-têtes) ou choisissez un fichier CSV. Colonnes reconnues : nom, entreprise, IFU, e-mail, téléphone, WhatsApp, adresse, notes.</p>
          <div className="flex flex-wrap gap-2">
            <label className="btn-ghost text-sm cursor-pointer"><Upload size={16} /> Choisir un fichier CSV<input type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
            <button type="button" className="btn-ghost text-sm" onClick={downloadTemplate}><Download size={16} /> Télécharger le modèle</button>
          </div>
          <textarea className="field min-h-[140px] font-mono text-xs" placeholder={'nom;email;telephone\nAwa Koffi;awa@example.com;97000001'} value={text} onChange={(e) => { setText(e.target.value); setReport(null); setChecked(false); setError(''); }} />
          {parsed && (
            <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1">
              <p><strong>{parsed.rows.length}</strong> ligne(s) détectée(s). Colonnes reconnues : {parsed.mapping.filter(Boolean).join(', ') || 'aucune'}.</p>
              {parsed.headers.some((_, i) => !parsed.mapping[i]) && <p className="text-amber-700 dark:text-amber-300">Colonnes ignorées : {parsed.headers.filter((_, i) => !parsed.mapping[i]).join(', ')}.</p>}
            </div>
          )}
          {validationProblem && <p className="text-xs text-red-600">{validationProblem}</p>}
          {error && <p className="text-xs text-red-600">{error}</p>}
          {report && report.dryRun && <ImportReportView report={report} />}
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-ghost text-sm" onClick={close}>Annuler</button>
            <button type="button" className="btn-ghost text-sm" disabled={busy || !parsed || !!validationProblem} onClick={() => run(true)}>Vérifier</button>
            <button type="button" className="btn-primary text-sm" disabled={busy || !checked || !report || report.aCreer === 0} onClick={() => run(false)}>{report ? `Importer ${report.aCreer} client(s)` : 'Importer'}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ImportReportView({ report }: { report: ClientImportReport }) {
  const rows: { label: string; value: number; tone?: string }[] = [
    { label: report.dryRun ? 'À importer' : 'Importés', value: report.dryRun ? report.aCreer : report.crees },
    { label: 'Doublons ignorés', value: report.doublons.length },
    { label: 'Lignes en erreur', value: report.erreurs.length, tone: 'text-red-600' },
    { label: 'Lignes vides', value: report.vides },
    { label: 'Au-delà de la limite de votre plan', value: report.ignoresLimite, tone: 'text-amber-700' },
  ].filter((r) => r.value > 0 || r.label === 'À importer' || r.label === 'Importés');
  const details = [
    ...report.erreurs.map((e) => `Ligne ${e.ligne} : ${e.message}`),
    ...report.doublons.map((d) => `Ligne ${d.ligne} (${d.nom}) : ${d.raison}`),
    ...report.avertissements.map((a) => `Ligne ${a.ligne} (${a.nom}) : ${a.message}`),
  ];
  return (
    <div className="rounded-xl border border-gray-200 dark:border-white/10 p-3 text-sm space-y-2">
      <ul className="space-y-1">{rows.map((r) => <li key={r.label} className="flex justify-between"><span>{r.label}</span><strong className={r.tone}>{r.value}</strong></li>)}</ul>
      {report.ignoresLimite > 0 && <p className="text-xs text-amber-700 dark:text-amber-300 flex gap-1"><AlertTriangle size={14} className="shrink-0" /> Votre plan est limité à {report.limitePlan} clients. Passez au plan Pro pour importer le reste.</p>}
      {details.length > 0 && <details className="text-xs"><summary className="cursor-pointer">Voir le détail ({details.length})</summary><ul className="mt-1 max-h-40 overflow-auto space-y-0.5 text-gray-600 dark:text-gray-300">{details.map((d, i) => <li key={i}>{d}</li>)}</ul></details>}
    </div>
  );
}
