import { useMemo, useState } from 'react';
import { Upload, CheckCircle2 } from 'lucide-react';
import Modal from './ui/Modal';
import { analyseReleve, confirmerReleve, type ReleveResultat } from '../api/payments';
import { lignesFromText } from '../utils/releve';
import { apiError, formatFCFA } from '../utils/format';

const SOURCES = [
  { id: 'mtn_money', label: 'MTN Money' },
  { id: 'moov_money', label: 'Moov Money' },
  { id: 'virement', label: 'Banque (virement)' },
];

const BADGES: Record<ReleveResultat['statut'], { label: string; cls: string }> = {
  propose: { label: 'Correspondance trouvée', cls: 'text-emerald-700 dark:text-emerald-300' },
  a_verifier: { label: 'À vérifier', cls: 'text-amber-700 dark:text-amber-300' },
  aucune: { label: 'Aucune facture trouvée', cls: 'text-gray-500' },
  deja_importe: { label: 'Déjà enregistré', cls: 'text-gray-500' },
};

export default function ReleveModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [source, setSource] = useState('mtn_money');
  const [resultats, setResultats] = useState<ReleveResultat[] | null>(null);
  const [choix, setChoix] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rapport, setRapport] = useState<{ crees: number; erreurs: string[] } | null>(null);

  const parsed = useMemo(() => (text.trim() ? lignesFromText(text) : null), [text]);

  const reset = () => { setText(''); setResultats(null); setChoix({}); setError(''); setRapport(null); };
  const close = () => { reset(); onClose(); };
  const onFile = async (file?: File) => { if (file) { reset(); setText(await file.text()); } };

  const analyser = async () => {
    if (!parsed || parsed.lignes.length === 0) return;
    setBusy(true); setError('');
    try {
      const res = await analyseReleve(parsed.lignes);
      setResultats(res.data.resultats);
      const defaults: Record<number, string> = {};
      res.data.resultats.forEach((r) => { if (r.statut === 'propose') defaults[r.index] = r.candidats[0].invoice; });
      setChoix(defaults);
    } catch (err) { setError(apiError(err)); } finally { setBusy(false); }
  };

  const aEnregistrer = resultats ? resultats.filter((r) => choix[r.index]) : [];

  const enregistrer = async () => {
    if (!parsed || !resultats) return;
    setBusy(true); setError('');
    try {
      const res = await confirmerReleve(aEnregistrer.map((r) => {
        const l = parsed.lignes[r.index];
        return { invoice: choix[r.index], montant: l.montant, methode: source, date: l.date || undefined, libelle: l.libelle, key: r.key };
      }));
      setRapport({ crees: res.data.crees.length, erreurs: res.data.erreurs.map((e) => `Ligne ${aEnregistrer[e.index] ? aEnregistrer[e.index].index + 2 : e.index + 2} : ${e.message}`) });
      onDone();
    } catch (err) { setError(apiError(err)); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={close} title="Rapprocher un relevé" size="lg">
      {rapport ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={20} className="shrink-0" /><p><strong>{rapport.crees}</strong> paiement(s) enregistré(s) et factures mises à jour.</p></div>
          {rapport.erreurs.length > 0 && <ul className="text-xs text-red-600 space-y-1">{rapport.erreurs.map((e) => <li key={e}>{e}</li>)}</ul>}
          <button className="btn-primary w-full justify-center" onClick={close}>Terminer</button>
        </div>
      ) : !resultats ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">Collez les lignes de votre relevé (depuis Excel, ou le fichier CSV de votre banque ou de votre compte Mobile Money). Oryxa cherche les factures à encaisser qui correspondent. Rien n’est enregistré tant que vous n’avez pas confirmé.</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn-ghost text-sm cursor-pointer"><Upload size={16} /> Choisir un fichier CSV<input type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
            <select className="field !w-auto text-sm" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source du relevé">{SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          </div>
          <textarea className="field min-h-[140px] font-mono text-xs" placeholder={'Date;Description;Crédit\n01/12/2026;Paiement de Kossi Agbo;245000'} value={text} onChange={(e) => { setText(e.target.value); setError(''); }} />
          {parsed && (
            <p className="text-xs text-gray-600 dark:text-gray-300">
              <strong>{parsed.lignes.length}</strong> encaissement(s) détecté(s){parsed.ignorees > 0 ? `, ${parsed.ignorees} ligne(s) ignorée(s) (débits ou lignes vides)` : ''}.
              {!parsed.colonnes.montant && <span className="text-red-600"> Aucune colonne de montant reconnue : la première ligne doit contenir des en-têtes comme « Date », « Description », « Crédit ».</span>}
            </p>
          )}
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost text-sm" onClick={close}>Annuler</button>
            <button type="button" className="btn-primary text-sm" disabled={busy || !parsed || parsed.lignes.length === 0} onClick={analyser}>{busy ? 'Analyse…' : 'Analyser le relevé'}</button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">Vérifiez les correspondances. Choisissez la facture à créditer pour chaque ligne, ou laissez « Ne pas enregistrer ».</p>
          <ul className="max-h-[50vh] overflow-y-auto divide-y divide-gray-100 dark:divide-white/10 rounded-xl border border-gray-200 dark:border-white/10">
            {resultats.map((r) => {
              const l = parsed!.lignes[r.index];
              const badge = BADGES[r.statut];
              const selected = r.candidats.find((c) => c.invoice === choix[r.index]);
              return (
                <li key={r.key} className="p-3 space-y-2 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">{formatFCFA(l.montant)}</span>
                    <span className="text-xs text-gray-500">{l.date || 'Date inconnue'}</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 break-words">{l.libelle || '—'}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-medium ${badge.cls}`}>{badge.label}</span>
                    <select className="field !w-auto text-xs flex-1 min-w-[12rem]" disabled={r.statut === 'deja_importe' || r.statut === 'aucune'} value={choix[r.index] || ''} onChange={(e) => setChoix((c) => ({ ...c, [r.index]: e.target.value }))}>
                      <option value="">Ne pas enregistrer</option>
                      {r.candidats.map((c) => <option key={c.invoice} value={c.invoice}>{c.numero} — {c.client || 'Client'} — reste {formatFCFA(c.reste)}</option>)}
                    </select>
                  </div>
                  {selected && <p className="text-[11px] text-gray-500">{selected.raisons.join(' · ')}{l.montant < selected.reste ? ` · paiement partiel : il restera ${formatFCFA(selected.reste - l.montant)}` : ''}</p>}
                </li>
              );
            })}
          </ul>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost text-sm" onClick={() => setResultats(null)}>Retour</button>
            <button type="button" className="btn-primary text-sm" disabled={busy || aEnregistrer.length === 0} onClick={enregistrer}>{busy ? 'Enregistrement…' : `Enregistrer ${aEnregistrer.length} paiement(s)`}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
