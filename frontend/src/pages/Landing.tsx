import { Link } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, BarChart3, Check, ChevronDown, FileSpreadsheet, FileText, Paperclip, Receipt, Send, Smartphone, Users, Wallet, Heart } from 'lucide-react';
import OryxaLogo from '../components/OryxaLogo';
import { TemplateThumb } from '../components/TemplatePicker';
import '../landing.css';

/* ------------------------------ Maquettes du produit ------------------------------ */

function MockInvoice() {
  return (
    <div className="ox-card" aria-hidden="true">
      <div className="ox-row"><strong>Facture F-2026-021</strong><span className="ox-chip ox-chip-amber">Envoyée</span></div>
      <div className="ox-row"><span className="ox-muted">Client</span><span>Kossi Agbo</span></div>
      <div className="ox-row"><span>Coupe et couture, 2 tenues</span><span>180 000</span></div>
      <div className="ox-row"><span>Livraison</span><span>5 000</span></div>
      <div className="ox-total"><span>Total</span><span>185 000 FCFA</span></div>
      <span className="ox-paybtn">Payer en ligne</span>
    </div>
  );
}

function MockPaymentToast() {
  return (
    <div className="ox-card ox-toast" aria-hidden="true">
      <span className="ox-avatar" style={{ background: '#e3f4ea', color: '#137a4d' }}><Check size={18} /></span>
      <div><strong>Paiement reçu</strong><div className="ox-muted">MTN Money · 185 000 FCFA</div></div>
    </div>
  );
}

function MockPay() {
  return (
    <div className="ox-card" aria-hidden="true" style={{ maxWidth: 340, marginLeft: 'auto', marginRight: 'auto' }}>
      <div className="ox-muted">Facture F-2026-021</div>
      <div style={{ fontSize: 26, fontWeight: 800, margin: '2px 0 10px' }}>185 000 FCFA</div>
      {['MTN Money', 'Moov Money', 'Carte bancaire'].map((m, i) => (
        <div className="ox-row" key={m}><span><b>{m}</b></span><span className={`ox-chip ${i === 0 ? 'ox-chip-amber' : 'ox-chip-blue'}`}>{i === 0 ? 'Choisi' : 'Disponible'}</span></div>
      ))}
      <span className="ox-paybtn">Payer 185 000 FCFA</span>
    </div>
  );
}

function MockExpenses() {
  const rows = [['Tissu wax', 'Matières', '42 000'], ['Transport livraison', 'Déplacements', '6 500'], ['Loyer atelier', 'Loyer', '60 000']];
  return (
    <div className="ox-card" aria-hidden="true">
      <div className="ox-row"><strong>Dépenses de décembre</strong><span className="ox-chip ox-chip-red">3 reçus</span></div>
      {rows.map(([l, c, m]) => (
        <div className="ox-row" key={l}><span><Paperclip size={14} style={{ verticalAlign: '-2px', color: '#d9524d' }} /> {l}<div className="ox-muted">{c}</div></span><b>{m}</b></div>
      ))}
    </div>
  );
}

function MockClients() {
  const rows: [string, string, string, string, string][] = [['KA', 'Kossi Agbo', '3 factures', '#ffe8df', '#b93f3a'], ['SB', 'SOBEBRA SA', '8 factures', '#e5eefc', '#1d4fb8'], ['AK', 'Awa Koffi', '1 devis', '#e3f4ea', '#137a4d']];
  return (
    <div className="ox-card" aria-hidden="true">
      <div className="ox-row"><strong>Clients</strong><span className="ox-chip ox-chip-blue">Importer</span></div>
      {rows.map(([i, n, d, bg, fg]) => (
        <div className="ox-row" key={n}><span style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span className="ox-avatar" style={{ background: bg, color: fg }}>{i}</span><b>{n}</b></span><span className="ox-muted">{d}</span></div>
      ))}
    </div>
  );
}

function MockDash() {
  return (
    <div className="ox-card" aria-hidden="true">
      <div className="ox-stats">
        <div className="ox-stat"><span className="ox-muted">Encaissé ce mois</span><b>1 240 000</b></div>
        <div className="ox-stat"><span className="ox-muted">À encaisser</span><b>385 000</b></div>
      </div>
      <div className="ox-bars"><i style={{ height: '40%' }} /><i style={{ height: '62%' }} /><i style={{ height: '48%' }} /><i style={{ height: '80%' }} /><i style={{ height: '70%' }} /><i style={{ height: '100%' }} /></div>
    </div>
  );
}

function MockExport() {
  return (
    <div className="ox-card" aria-hidden="true">
      <div className="ox-row"><strong>export-comptable.xlsx</strong><span className="ox-chip ox-chip-green">Excel</span></div>
      {['Factures', 'Paiements', 'Dépenses', 'Synthèse'].map((o) => <div className="ox-row" key={o}><span><FileSpreadsheet size={14} style={{ verticalAlign: '-2px' }} /> {o}</span><span className="ox-muted">Onglet</span></div>)}
    </div>
  );
}

/* ------------------------------ Contenu ------------------------------ */

const ONGLETS = [
  {
    id: 'facturation', label: 'Facturation', gratuit: true, icon: FileText, tone: 'peach',
    titre: 'Un logiciel de facturation gratuit pour démarrer',
    texte: [
      'Créez des **devis** et des **factures** professionnels avec numérotation automatique, TVA, remises et logo. Un devis accepté par votre client se transforme en facture en un clic.',
      'Envoyez vos documents par e-mail ou par WhatsApp, et choisissez parmi **13 modèles de PDF**. Le plan gratuit permet 5 factures, 5 devis et 20 clients par mois.',
    ],
    visuel: <><MockInvoice /><MockPaymentToast /></>,
  },
  {
    id: 'paiements', label: 'Paiements', gratuit: false, icon: Wallet, tone: 'mint',
    titre: 'Faites-vous payer en Mobile Money',
    texte: [
      'Ajoutez un lien de paiement à vos factures. Votre client paie avec **MTN Money, Moov Money ou sa carte bancaire**, sans créer de compte. La facture passe en payée automatiquement.',
      'Un client vous a payé autrement ? Enregistrez le paiement à la main, ou **rapprochez votre relevé** Mobile Money ou bancaire : Oryxa retrouve les factures correspondantes.',
    ],
    visuel: <MockPay />,
  },
  {
    id: 'depenses', label: 'Dépenses', gratuit: false, icon: Receipt, tone: 'butter',
    titre: 'Gardez vos justificatifs au même endroit',
    texte: [
      'Enregistrez vos dépenses par catégorie et joignez la **photo ou le PDF du reçu** depuis votre téléphone.',
      'Tout se retrouve ensuite dans l’export Excel que vous remettez à votre comptable.',
    ],
    visuel: <MockExpenses />,
  },
  {
    id: 'clients', label: 'Clients', gratuit: false, icon: Users, tone: 'sky',
    titre: 'Vos clients, bien rangés',
    texte: [
      'Une fiche par client avec l’historique de ses devis, factures et paiements.',
      '**Importez votre liste** depuis Excel ou un fichier CSV : Oryxa vérifie le fichier et signale les doublons avant d’importer.',
    ],
    visuel: <MockClients />,
  },
  {
    id: 'pilotage', label: 'Pilotage', gratuit: false, icon: BarChart3, tone: 'peach',
    titre: 'Vos chiffres à jour, sans calcul',
    texte: [
      'Chiffre d’affaires, factures impayées, meilleurs clients : le tableau de bord se met à jour à chaque paiement.',
      'Les **relances automatiques** préviennent vos clients quand une facture est en retard (plan Pro).',
    ],
    visuel: <MockDash />,
  },
];

const OFFRES = [
  { nom: 'Gratuit', accroche: 'Pour découvrir Oryxa avec de vrais clients.', main: false, cta: 'Démarrer gratuitement',
    points: ['5 factures et 5 devis par mois', '20 clients par mois', 'Modèle de PDF Classique', 'Aucune carte bancaire requise'] },
  { nom: 'Pro', accroche: 'Pour facturer toutes les semaines sans limite.', main: true, cta: 'Essayer Pro',
    points: ['Factures, devis et clients sans limite', 'Les 13 modèles de PDF et votre logo', 'Relances automatiques', 'Factures récurrentes', 'Statistiques et export comptable'] },
  { nom: 'Business', accroche: 'Pour travailler à plusieurs.', main: false, cta: 'Essayer Business',
    points: ['Tout le plan Pro', 'Jusqu’à 5 utilisateurs', 'Rôles : administrateur, collaborateur, comptable', 'Support prioritaire'] },
];

const ETAPES = [
  ['Créez votre compte', 'Indiquez votre e-mail et le nom de votre entreprise, puis ajoutez votre logo.'],
  ['Préparez votre facture', 'Choisissez un client, ajoutez vos prestations ou reprenez un devis accepté. Oryxa calcule les totaux.'],
  ['Envoyez et suivez', 'Envoyez par e-mail ou WhatsApp. Le statut de la facture change dès que le client paie.'],
];

const MODELES: [string, string][] = [['classique', 'Classique'], ['savane', 'Savane'], ['ocean', 'Océan'], ['terracotta', 'Terracotta'], ['atelier', 'Atelier'], ['horizon', 'Horizon'], ['prestige', 'Prestige'], ['noir', 'Noir']];

const FAQ: [string, string][] = [
  ['Qu’est-ce qu’un logiciel de facturation ?', 'Un logiciel de facturation est un outil en ligne qui permet de créer des devis et des factures, de les envoyer à vos clients et de suivre les paiements. Il numérote vos documents sans erreur, calcule la TVA et garde l’historique de chaque client. C’est plus fiable et plus rapide qu’un tableur.'],
  ['Oryxa est-il gratuit ?', 'Oui, vous pouvez commencer avec le plan gratuit, sans carte bancaire. Il permet 5 factures, 5 devis et 20 clients par mois. Les plans Pro et Business retirent ces limites et ajoutent des fonctions comme les relances automatiques, tous les modèles de PDF et l’export comptable.'],
  ['Mon client doit-il créer un compte pour me payer ?', 'Non. Il ouvre le lien reçu avec la facture, choisit MTN Money, Moov Money ou sa carte bancaire, et règle. Vous voyez le paiement dans Oryxa et la facture passe en payée.'],
  ['Et si mon client me paie en espèces ou par virement ?', 'Vous enregistrez le paiement vous-même en quelques secondes. Pour les virements et les paiements Mobile Money reçus hors d’Oryxa, la fonction de rapprochement lit votre relevé et retrouve les factures correspondantes.'],
  ['Puis-je reprendre ma liste de clients existante ?', 'Oui. Copiez vos clients depuis Excel ou choisissez un fichier CSV. Oryxa vérifie le fichier avant l’import, ignore les doublons et vous montre un rapport ligne par ligne.'],
  ['Puis-je partager mes chiffres avec mon comptable ?', 'Oui. Vous exportez un fichier Excel pour la période de votre choix, avec vos factures, paiements, dépenses et une synthèse. Avec le plan Business, vous pouvez aussi inviter votre comptable avec un accès en lecture seule.'],
  ['La facture normalisée de la DGI est-elle disponible ?', 'Nous terminons l’intégration avec e-MECeF, le dispositif de la Direction générale des impôts. Nous l’annoncerons ici dès qu’elle sera ouverte à tous les utilisateurs.'],
  ['Puis-je utiliser Oryxa sur mon téléphone ?', 'Oui. Oryxa fonctionne dans le navigateur de votre téléphone et peut s’installer sur l’écran d’accueil comme une application. Vous pouvez même photographier un reçu pour l’ajouter à une dépense.'],
];

const bold = (s: string) => s.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

/* ------------------------------ Page ------------------------------ */

export default function Landing() {
  const [onglet, setOnglet] = useState(ONGLETS[0].id);
  const [ouvert, setOuvert] = useState<number | null>(0);
  const actif = ONGLETS.find((o) => o.id === onglet) ?? ONGLETS[0];

  return (
    <div className="ox-page">
      <header className="ox-header">
        <div className="ox-wrap">
          <Link to="/" aria-label="Oryxa, accueil"><OryxaLogo size={36} nameClassName="font-extrabold text-xl text-[#14161f]" /></Link>
          <nav className="ox-nav" aria-label="Navigation principale">
            <span className="ox-nav-links">
              <a href="#fonctions">Fonctionnalités</a>
              <a href="#offres">Offres</a>
              <a href="#questions">Questions</a>
            </span>
            <Link to="/login">Me connecter</Link>
            <Link to="/register" className="ox-btn ox-btn-red">Créer un compte</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="ox-hero">
          <div className="ox-wrap ox-hero-grid">
            <div>
              <h1>Vous vendez. Oryxa facture et encaisse.</h1>
              <p className="ox-hero-label">Avec Oryxa, vous pouvez :</p>
              <div className="ox-tiles">
                <Link to="/register" className="ox-tile"><span className="ox-tile-ico" style={{ background: '#ffe8df', color: '#b93f3a' }}><FileText size={20} /></span><span>Créer un devis<small>Gratuit</small></span></Link>
                <Link to="/register" className="ox-tile"><span className="ox-tile-ico" style={{ background: '#e5eefc', color: '#1d4fb8' }}><Send size={20} /></span><span>Envoyer une facture<small>Gratuit</small></span></Link>
                <Link to="/register" className="ox-tile"><span className="ox-tile-ico" style={{ background: '#e3f4ea', color: '#137a4d' }}><Wallet size={20} /></span><span>Encaisser en Mobile Money</span></Link>
                <Link to="/register" className="ox-tile"><span className="ox-tile-ico" style={{ background: '#fff2d4', color: '#8a5a00' }}><Receipt size={20} /></span><span>Garder mes reçus</span></Link>
              </div>
              <p className="ox-hero-note">Sans carte bancaire. Vous pouvez changer d’offre à tout moment.</p>
            </div>
            <div><MockInvoice /><MockPaymentToast /></div>
          </div>
        </section>

        <div className="ox-rails">
          <div className="ox-wrap"><strong>Vos clients paient avec</strong><span>MTN Money</span><span>Moov Money</span><span>Carte bancaire</span><span>via FedaPay</span></div>
        </div>

        <section className="ox-section">
          <div className="ox-wrap">
            <h2 className="ox-h2">Pourquoi choisir Oryxa ?</h2>
            <div className="ox-pillars">
              <div className="ox-pillar"><div className="ox-pillar-disc" style={{ background: '#ffe8df', color: '#b93f3a' }}><Smartphone size={34} /></div><h3>Simple</h3><p>Devis, factures, paiements et dépenses au même endroit, sur ordinateur comme sur téléphone.</p></div>
              <div className="ox-pillar"><div className="ox-pillar-disc" style={{ background: '#e3f4ea', color: '#137a4d' }}><Wallet size={34} /></div><h3>Pensé pour le Bénin</h3><p>Prix en FCFA, paiement MTN Money et Moov Money, partage des documents par WhatsApp.</p></div>
              <div className="ox-pillar"><div className="ox-pillar-disc" style={{ background: '#fff2d4', color: '#8a5a00' }}><Heart size={34} /></div><h3>Gratuit pour démarrer</h3><p>Un plan gratuit, sans carte bancaire, pour tester avec de vrais clients avant de choisir une offre.</p></div>
            </div>
          </div>
        </section>

        <section id="fonctions" className="ox-section ox-section-soft">
          <div className="ox-wrap">
            <h2 className="ox-h2">Une application tout-en-un, simple à prendre en main</h2>
            <div className="ox-tabs" role="tablist" aria-label="Fonctionnalités">
              {ONGLETS.map((o) => (
                <button key={o.id} role="tab" aria-selected={o.id === onglet} className="ox-tab" onClick={() => setOnglet(o.id)}>
                  <o.icon size={16} />{o.label}{o.gratuit && <em>Gratuit</em>}
                </button>
              ))}
            </div>
            <div className={`ox-panel ox-tone-${actif.tone}`} role="tabpanel">
              <div>
                <h3>{actif.titre}</h3>
                {actif.texte.map((t) => <p key={t}>{bold(t)}</p>)}
                <div className="ox-panel-cta">
                  <Link to="/register" className="ox-btn ox-btn-red">Créer mon compte gratuit <ArrowRight size={16} /></Link>
                  <span>Sans carte bancaire</span>
                </div>
              </div>
              <div>{actif.visuel}</div>
            </div>
          </div>
        </section>

        <section id="offres" className="ox-section">
          <div className="ox-wrap">
            <h2 className="ox-h2">Des offres simples</h2>
            <p className="ox-lead">Commencez gratuitement, puis passez à une offre supérieure quand votre activité grandit.</p>
            <div className="ox-plans">
              {OFFRES.map((o) => (
                <div key={o.nom} className={`ox-plan${o.main ? ' ox-plan-main' : ''}`}>
                  {o.main && <span className="ox-plan-tag">La plus complète pour un usage régulier</span>}
                  <h3>{o.nom}</h3>
                  <p className="ox-muted">{o.accroche}</p>
                  <ul>{o.points.map((p) => <li key={p}><Check size={16} /> {p}</li>)}</ul>
                  <Link to="/register" className={`ox-btn ${o.main ? 'ox-btn-red' : 'ox-btn-line'}`}>{o.cta}</Link>
                </div>
              ))}
            </div>
            <p className="ox-fine">Les tarifs en FCFA s’affichent dans votre espace après l’inscription.</p>
          </div>
        </section>

        <section className="ox-section ox-section-soft">
          <div className="ox-wrap">
            <h2 className="ox-h2">Votre première facture en trois étapes</h2>
            <div className="ox-steps">
              {ETAPES.map(([t, d], i) => (
                <div className="ox-step" key={t}><div className="ox-step-n">{i + 1}</div><h3>{t}</h3><p>{d}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="ox-section">
          <div className="ox-wrap">
            <h2 className="ox-h2">Des documents à l’image de votre entreprise</h2>
            <p className="ox-lead">13 modèles de PDF pour vos devis, factures et reçus. Vous choisissez le vôtre avant l’envoi. Le plan gratuit inclut le modèle Classique, les autres sont disponibles avec les offres Pro et Business.</p>
            <div className="ox-models">
              {MODELES.map(([id, nom]) => (
                <div className="ox-model" key={id}><div className="ox-model-page"><TemplateThumb id={id} /></div>{nom}</div>
              ))}
            </div>
          </div>
        </section>

        <section className="ox-section" style={{ paddingTop: 0 }}>
          <div className="ox-wrap">
            <div className="ox-split">
              <div>
                <h2>Partagez vos chiffres avec votre comptable</h2>
                <p>Exportez en un clic un fichier Excel avec vos factures, vos paiements, vos dépenses et une synthèse de la période.</p>
                <p style={{ marginTop: 12 }}>Avec l’offre Business, invitez votre comptable avec un accès en lecture seule : il consulte vos données sans pouvoir rien modifier.</p>
                <div className="ox-panel-cta"><Link to="/register" className="ox-btn ox-btn-red">Créer mon compte gratuit <ArrowRight size={16} /></Link></div>
              </div>
              <MockExport />
            </div>
          </div>
        </section>

        <section id="questions" className="ox-section ox-section-soft">
          <div className="ox-wrap">
            <h2 className="ox-h2">En savoir plus sur notre logiciel</h2>
            <div className="ox-faq">
              {FAQ.map(([q, a], i) => (
                <div className="ox-q" key={q} data-open={ouvert === i}>
                  <button type="button" aria-expanded={ouvert === i} onClick={() => setOuvert(ouvert === i ? null : i)}>{q}<ChevronDown size={20} /></button>
                  {ouvert === i && <div>{a}</div>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="ox-final">
          <div className="ox-wrap">
            <h2>Créez votre première facture dès aujourd’hui</h2>
            <p>Inscrivez-vous gratuitement, ajoutez un client et envoyez votre facture. Aucune carte bancaire n’est demandée.</p>
            <Link to="/register" className="ox-btn ox-btn-red ox-btn-lg">Créer mon compte gratuit <ArrowRight size={18} /></Link>
          </div>
        </section>
      </main>

      <footer className="ox-footer">
        <div className="ox-wrap">
          <div className="ox-footer-grid">
            <div>
              <OryxaLogo size={32} nameClassName="font-extrabold text-lg text-white" />
              <p style={{ marginTop: 12, maxWidth: 280 }}>Le logiciel de facturation en ligne pour les entrepreneurs et les petites entreprises du Bénin.</p>
            </div>
            <div><h4>Produit</h4><a href="#fonctions">Fonctionnalités</a><a href="#offres">Offres</a><a href="#questions">Questions</a></div>
            <div><h4>Mon compte</h4><Link to="/register">Créer un compte</Link><Link to="/login">Me connecter</Link><Link to="/affiliation">Parrainage</Link></div>
            <div><h4>Informations</h4><Link to="/cgu">Conditions d’utilisation</Link><Link to="/confidentialite">Confidentialité</Link><Link to="/mentions-legales">Mentions légales</Link></div>
          </div>
          <div className="ox-footer-base">© {new Date().getFullYear()} Oryxa. Tous droits réservés.</div>
        </div>
      </footer>
    </div>
  );
}
