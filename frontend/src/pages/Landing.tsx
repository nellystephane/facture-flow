import { Link } from 'react-router-dom';
import { useState, type ReactNode } from 'react';
import { ArrowRight, BellRing, BarChart3, FileText, FileSpreadsheet, Plus, Receipt, Send, Smartphone, Users, Wallet, X, Lock, MessageCircle } from 'lucide-react';
import OryxaLogo from '../components/OryxaLogo';
import Reveal from '../components/ui/Reveal';
import { TemplateThumb } from '../components/TemplatePicker';

/*
 * Hiérarchie de couleur (chaque couleur a UN rôle) :
 *  rouge  = agir / marque (boutons, soulignement)
 *  encre  = structure et texte
 *  vert   = argent entré, payé
 *  ambre  = en attente, à relancer
 *  bleu   = s'organiser, comprendre (clients, chiffres)
 */
type Tone = 'rouge' | 'vert' | 'ambre' | 'bleu';

const ETAPES: { n: string; titre: string; texte: string; tone: Tone }[] = [
  { n: '1', titre: 'Créez votre compte', texte: 'Inscrivez-vous avec votre adresse e-mail, indiquez le nom de votre entreprise et ajoutez votre logo.', tone: 'rouge' },
  { n: '2', titre: 'Préparez votre facture', texte: 'Choisissez un client, ajoutez vos prestations ou reprenez un devis accepté. Oryxa calcule les totaux et génère le PDF.', tone: 'bleu' },
  { n: '3', titre: 'Envoyez et suivez le paiement', texte: 'Envoyez la facture par e-mail ou par WhatsApp. Votre client peut payer en ligne et vous voyez le statut à jour.', tone: 'vert' },
];

const FONCTIONS: { titre: string; texte: string; tone: Tone; icon: typeof FileText }[] = [
  { titre: 'Devis et factures', texte: 'Numérotation automatique, TVA, remises et plusieurs devises. Un devis accepté par votre client se transforme en facture.', tone: 'rouge', icon: FileText },
  { titre: 'Paiement en ligne', texte: 'Chaque facture peut contenir un lien de paiement : MTN Money, Moov Money ou carte bancaire. Votre client n’a pas besoin de créer de compte.', tone: 'vert', icon: Wallet },
  { titre: 'Relances automatiques', texte: 'Quand une facture est en retard, Oryxa envoie des rappels par e-mail à votre client. Disponible avec le plan Pro.', tone: 'ambre', icon: BellRing },
  { titre: 'Clients', texte: 'Une fiche par client avec l’historique de ses devis, factures et paiements. Importez votre liste existante depuis Excel ou un fichier CSV.', tone: 'bleu', icon: Users },
  { titre: 'Dépenses et justificatifs', texte: 'Enregistrez vos dépenses par catégorie et joignez la photo ou le PDF du reçu pour ne rien perdre.', tone: 'ambre', icon: Receipt },
  { titre: 'Tableau de bord', texte: 'Chiffre d’affaires, factures impayées, meilleurs clients : les chiffres de votre activité, à jour à chaque connexion.', tone: 'bleu', icon: BarChart3 },
  { titre: 'Export pour votre comptable', texte: 'Un fichier Excel avec vos factures, paiements, dépenses et une synthèse. Le plan Business permet aussi d’inviter votre comptable en lecture seule.', tone: 'rouge', icon: FileSpreadsheet },
  { titre: 'Sur téléphone', texte: 'Installez Oryxa sur l’écran d’accueil de votre téléphone et créez une facture où que vous soyez.', tone: 'vert', icon: Smartphone },
];

const MODELES = [
  { id: 'classique', nom: 'Classique' }, { id: 'savane', nom: 'Savane' }, { id: 'ocean', nom: 'Océan' }, { id: 'terracotta', nom: 'Terracotta' },
  { id: 'atelier', nom: 'Atelier' }, { id: 'horizon', nom: 'Horizon' }, { id: 'prestige', nom: 'Prestige' }, { id: 'noir', nom: 'Noir' },
];

const METIERS = ['Freelances et consultants', 'Artisans et prestataires de services', 'Commerçants et grossistes', 'Petites entreprises et agences'];

const FORMULES: { nom: string; texte: string; tone: Tone }[] = [
  { nom: 'Gratuit', texte: '5 factures, 5 devis et 20 clients par mois, avec le modèle de PDF Classique. Pour découvrir Oryxa et facturer à petite échelle.', tone: 'bleu' },
  { nom: 'Pro', texte: 'Factures, devis et clients sans limite. Tous les modèles de PDF, votre logo, les relances automatiques, les factures récurrentes, les statistiques et l’export comptable.', tone: 'rouge' },
  { nom: 'Business', texte: 'Tout le plan Pro, avec jusqu’à 5 utilisateurs, des rôles (administrateur, collaborateur, comptable) et un support prioritaire.', tone: 'vert' },
];

const TERRAIN: [string, string, typeof Lock][] = [
  ['Mobile Money et cartes', 'Vos clients paient en MTN Money, Moov Money ou par carte bancaire. Les paiements passent par FedaPay.', Wallet],
  ['E-mail et WhatsApp', 'Envoyez vos documents par e-mail ou partagez-les en un clic sur WhatsApp, là où vos clients vous répondent.', MessageCircle],
  ['Vos données restent les vôtres', 'Vos clients et vos factures ne sont visibles que par vous et les personnes que vous invitez.', Lock],
];

const FAQ = [
  { q: 'Oryxa est-il gratuit ?', a: 'Le plan gratuit permet de commencer, avec 5 factures, 5 devis et 20 clients par mois. Les plans Pro et Business retirent ces limites et ajoutent des fonctions comme les relances automatiques, tous les modèles de PDF et l’export comptable.' },
  { q: 'Mon client doit-il créer un compte pour payer ?', a: 'Non. Il ouvre le lien reçu avec la facture, choisit son moyen de paiement et règle.' },
  { q: 'Quels moyens de paiement mes clients peuvent-ils utiliser ?', a: 'MTN Money, Moov Money et carte bancaire. Si un client vous paie en espèces ou par virement, vous enregistrez le paiement vous-même en quelques secondes.' },
  { q: 'Puis-je reprendre ma liste de clients existante ?', a: 'Oui. Vous pouvez copier vos clients depuis Excel ou choisir un fichier CSV. Oryxa vérifie le fichier avant l’import et ignore les doublons.' },
  { q: 'Puis-je partager mes chiffres avec mon comptable ?', a: 'Oui. Vous exportez un fichier Excel pour la période de votre choix. Avec le plan Business, vous pouvez aussi inviter votre comptable avec un accès en lecture seule.' },
  { q: 'La facture normalisée de la DGI est-elle disponible ?', a: 'Nous terminons l’intégration avec e-MECeF, le dispositif de la DGI. Nous l’annoncerons ici quand elle sera ouverte à tous les utilisateurs.' },
  { q: 'Puis-je utiliser Oryxa sur mon téléphone ?', a: 'Oui. Oryxa fonctionne dans le navigateur et peut s’installer sur l’écran d’accueil comme une application.' },
  { q: 'Puis-je travailler à plusieurs ?', a: 'Oui, avec le plan Business : jusqu’à 5 utilisateurs, chacun avec son rôle.' },
];

function FaqItem({ item, open, onToggle }: { item: (typeof FAQ)[number]; open: boolean; onToggle: () => void }) {
  return (
    <div className={`lp-faq-item ${open ? 'is-open' : ''}`}>
      <button type="button" onClick={onToggle} className="lp-faq-q" aria-expanded={open}>
        <span>{item.q}</span>
        {open ? <X size={18} /> : <Plus size={18} />}
      </button>
      {open && <div className="lp-faq-a">{item.a}</div>}
    </div>
  );
}

/** Aperçu de produit : une vraie facture, un bouton Payer, deux notifications. Purement illustratif. */
function HeroMockup(): ReactNode {
  return (
    <div className="lp-mock" aria-hidden="true">
      <div className="lp-mock-doc">
        <div className="lp-mock-top">
          <div><p className="lp-mock-k">Facture</p><p className="lp-mock-n">F-2026-014</p></div>
          <span className="lp-pill lp-pill-vert">Payée</span>
        </div>
        <div className="lp-mock-client"><span className="lp-avatar">KA</span><div><p>Kossi Agbo</p><small>Cotonou</small></div></div>
        <div className="lp-mock-lines">
          <div><span>Création du logo</span><b>80 000</b></div>
          <div><span>Charte graphique</span><b>120 000</b></div>
          <div><span>Déclinaisons réseaux</span><b>45 000</b></div>
        </div>
        <div className="lp-mock-total"><span>Total</span><b>245 000 F</b></div>
        <div className="lp-mock-pay"><Send size={14} /> Payer en ligne</div>
      </div>
      <div className="lp-float lp-float-a"><span className="lp-dot lp-dot-vert" /><div><b>+ 245 000 F</b><small>Paiement reçu · MTN Money</small></div></div>
      <div className="lp-float lp-float-b"><span className="lp-dot lp-dot-ambre" /><div><b>Relance envoyée</b><small>Facture F-2026-011 · J+3</small></div></div>
    </div>
  );
}

export default function Landing() {
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  return (
    <div className="lp-page">
      <header className="lp-header">
        <Link to="/" aria-label="Oryxa, accueil" className="shrink-0">
          <OryxaLogo size={38} nameClassName="font-extrabold text-xl text-[#0a0a0c]" />
        </Link>
        <nav className="lp-nav">
          <a href="#fonctions" className="lp-link">Fonctionnalités</a>
          <a href="#formules" className="lp-link">Formules</a>
          <a href="#faq" className="lp-link">Questions</a>
          <Link to="/login" className="lp-link">Se connecter</Link>
          <Link to="/register" className="btn-primary lp-btn-sm">Créer mon compte</Link>
        </nav>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-grid">
            <div className="fx-stagger">
              <p className="lp-kicker"><span className="lp-kicker-dot" /> Facturation en ligne pour entrepreneurs et petites entreprises</p>
              <h1>
                Créez vos factures et faites-vous payer par <span className="lp-underline">Mobile Money.</span>
              </h1>
              <p className="lp-lead">
                Avec Oryxa, vous éditez vos devis et vos factures, vous les envoyez par e-mail ou WhatsApp, et vous suivez les paiements de vos clients depuis un seul outil. Le plan gratuit suffit pour commencer.
              </p>
              <div className="lp-actions">
                <Link to="/register" className="btn-primary lp-btn">Commencer gratuitement <ArrowRight size={18} /></Link>
                <a href="#fonctions" className="lp-link-quiet">Découvrir les fonctionnalités</a>
              </div>
              <p className="lp-reassure">Sans carte bancaire · Prêt en quelques minutes</p>
            </div>
            <HeroMockup />
          </div>
          <ul className="lp-rails" aria-label="Moyens de paiement acceptés">
            <li><span className="lp-rail lp-rail-mtn" />MTN Money</li>
            <li><span className="lp-rail lp-rail-moov" />Moov Money</li>
            <li><span className="lp-rail lp-rail-card" />Cartes bancaires</li>
            <li><span className="lp-rail lp-rail-fp" />via FedaPay</li>
          </ul>
        </section>

        <section id="etapes" className="lp-section">
          <Reveal><p className="lp-eyebrow">Pour démarrer</p><h2 className="lp-h2">Votre première facture en quelques minutes</h2></Reveal>
          <div className="lp-steps">
            {ETAPES.map((e, i) => (
              <Reveal key={e.n} delay={i * 110} className={`lp-step tone-${e.tone}`}>
                <span className="lp-step-n">{e.n}</span>
                <h3>{e.titre}</h3>
                <p>{e.texte}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="fonctions" className="lp-section lp-section-tint">
          <Reveal><p className="lp-eyebrow">Fonctionnalités</p><h2 className="lp-h2">Tout ce qu’il faut pour gérer vos ventes au même endroit</h2></Reveal>
          <div className="lp-gains">
            {FONCTIONS.map((g, i) => (
              <Reveal key={g.titre} delay={(i % 3) * 100} className={`lp-gain tone-${g.tone}`}>
                <span className="lp-gain-ico"><g.icon size={20} /></span>
                <h3>{g.titre}</h3>
                <p>{g.texte}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-section">
          <Reveal>
            <p className="lp-eyebrow">Vos documents</p>
            <h2 className="lp-h2">Un modèle de PDF qui correspond à l’image de votre entreprise</h2>
            <p className="lp-sub">Treize modèles pour vos devis, factures et reçus. Vous choisissez le vôtre avant l’envoi et vous pouvez en changer à tout moment. Le plan gratuit inclut le modèle Classique, les autres sont disponibles avec les plans Pro et Business.</p>
          </Reveal>
          <div className="lp-models">
            {MODELES.map((m, i) => (
              <Reveal key={m.id} delay={i * 70} className="lp-model">
                <div className="lp-model-page"><TemplateThumb id={m.id} /></div>
                <span>{m.nom}</span>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="lp-section lp-section-sand">
          <Reveal><p className="lp-eyebrow">Pour qui</p><h2 className="lp-h2">Pour toute activité qui facture régulièrement</h2></Reveal>
          <ul className="lp-metiers">
            {METIERS.map((m, i) => (
              <Reveal as="li" key={m} delay={i * 80}>{m}</Reveal>
            ))}
          </ul>
        </section>

        <section id="formules" className="lp-section">
          <Reveal><p className="lp-eyebrow">Formules</p><h2 className="lp-h2">Commencez gratuitement, passez à une formule supérieure quand vous en avez besoin</h2></Reveal>
          <div className="lp-gains">
            {FORMULES.map((f, i) => (
              <Reveal key={f.nom} delay={i * 100} className={`lp-gain tone-${f.tone}`}>
                <h3>{f.nom}</h3>
                <p>{f.texte}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={150}><p className="lp-sub" style={{ marginTop: 24 }}>Les tarifs en FCFA s’affichent dans votre espace après l’inscription. <Link to="/register" className="lp-link-quiet">Créer mon compte gratuit</Link></p></Reveal>
        </section>

        <section className="lp-section lp-section-tint">
          <Reveal><p className="lp-eyebrow">Conçu pour le terrain</p><h2 className="lp-h2">Pensé pour la façon dont vos clients paient et communiquent</h2></Reveal>
          <div className="lp-piliers">
            {TERRAIN.map(([titre, texte, Icon], i) => (
              <Reveal key={titre} delay={i * 120} className="lp-pilier">
                <Icon size={22} className="lp-pilier-ico" />
                <h3>{titre}</h3>
                <p>{texte}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="faq" className="lp-section lp-faq">
          <Reveal><p className="lp-eyebrow">Questions</p><h2 className="lp-h2">Questions fréquentes</h2></Reveal>
          <Reveal delay={100}>
            <div>
              {FAQ.map((item, i) => (
                <FaqItem key={item.q} item={item} open={faqOpen === i} onToggle={() => setFaqOpen(faqOpen === i ? null : i)} />
              ))}
            </div>
          </Reveal>
        </section>

        <section className="lp-final">
          <Reveal>
            <div className="lp-final-card">
              <h2>Prêt à créer votre première facture ?</h2>
              <p>Créez votre compte gratuit, ajoutez un client et envoyez votre facture. Aucune carte bancaire n’est demandée.</p>
              <Link to="/register" className="lp-btn-light">Commencer gratuitement <ArrowRight size={18} /></Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="lp-footer">
        <OryxaLogo size={30} nameClassName="font-bold text-base text-[#0a0a0c]" />
        <div className="lp-footer-links">
          <a href="#faq">Questions</a>
          <Link to="/affiliation">Parrainage</Link>
          <Link to="/cgu">CGU</Link>
          <Link to="/confidentialite">Confidentialité</Link>
          <Link to="/mentions-legales">Mentions légales</Link>
        </div>
        <p>© {new Date().getFullYear()} Oryxa</p>
      </footer>
    </div>
  );
}
