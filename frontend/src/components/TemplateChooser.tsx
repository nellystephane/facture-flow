import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import Modal from './ui/Modal';
import TemplatePicker, { PDF_TEMPLATES, TemplateThumb } from './TemplatePicker';

interface Props {
  value: string;
  onChange: (id: string) => void;
  allowed?: string[];
  lockedLabel?: string;
  /** « facture », « devis »… pour le texte de la fenêtre. */
  documentLabel?: string;
}

/** Bouton « Choisissez votre modèle » : affiche le modèle actuel, puis ouvre la galerie complète en fenêtre. */
export default function TemplateChooser({ value, onChange, allowed, lockedLabel, documentLabel = 'document' }: Props) {
  const [open, setOpen] = useState(false);
  const current = PDF_TEMPLATES.find((t) => t.id === value) ?? PDF_TEMPLATES[0];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center gap-4 rounded-2xl border border-gray-200 dark:border-white/10 p-3 text-left transition-soft hover:border-[#d9524d]/50 hover:bg-gray-50/70 dark:hover:bg-white/5"
      >
        <span className="h-[74px] w-14 shrink-0 overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm"><TemplateThumb id={current.id} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Modèle choisi</span>
          <span className="block font-bold text-[#0a0a0c] dark:text-white">{current.label}</span>
          <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{current.desc}</span>
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[#d9524d]">Choisissez votre modèle <ChevronRight size={16} /></span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Choisissez votre modèle" size="lg">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Ce modèle sera utilisé pour le PDF de votre {documentLabel}, téléchargé ou envoyé à votre client. Vous pouvez en changer à tout moment avant l’envoi.</p>
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <TemplatePicker value={value} onChange={(id) => { onChange(id); setOpen(false); }} allowed={allowed} lockedLabel={lockedLabel} />
        </div>
      </Modal>
    </>
  );
}
