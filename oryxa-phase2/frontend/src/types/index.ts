export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BankInfo {
  nomBanque?: string;
  titulaire?: string;
  iban?: string;
  rib?: string;
  swift?: string;
}

export interface AbonnementInfo {
  duree: '6mois' | '1an' | null;
  dateDebut?: string | null;
  dateFin?: string | null;
}

export interface User {
  id: string;
  nom: string;
  email: string;
  entreprise?: string;
  telephone?: string;
  whatsapp?: string;
  adresse?: string;
  logoUrl?: string;
  devise?: string;
  banque?: BankInfo;
  payoutSettings?: { enabled: boolean; mode: 'mobile_money' | 'bank_transfer'; provider: string; phone: string; phoneMasked?: string; country: string; titulaire: string; bank?: string; iban?: string; rib?: string; schedule: 'weekly' | 'monthly'; status?: 'pending' | 'active' | 'disabled'; emailConfirmed?: boolean; confirmedAt?: string | null };
  subscription?: 'gratuit' | 'pro' | 'business';
  abonnement?: AbonnementInfo;
  estPremium?: boolean;
  emailVerifie?: boolean;
  role?: 'proprietaire' | 'admin' | 'collaborateur' | 'comptable';
  estCollaborateur?: boolean;
}

export interface Client {
  _id: string;
  nom: string;
  entreprise?: string;
  ifu?: string;
  email?: string;
  telephone?: string;
  whatsapp?: string;
  adresse?: string;
  notes?: string;
  owner: string;
  createdAt?: string;
}

export interface Service {
  _id: string;
  nom: string;
  description?: string;
  prix: number;
  unite?: string;
  suiviStock?: boolean;
  stock?: number;
  seuilAlerte?: number;
  prixAchat?: number;
  owner: string;
  createdAt?: string;
}

export interface Item {
  description: string;
  quantite: number;
  prixUnitaire: number;
  taxGroup?: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | null;
  taxRate?: number;
  taxSpecific?: number;
  originalPrice?: number | null;
  priceModification?: string;
  service?: string | null;
}

export type InvoiceStatut =
  | 'brouillon' | 'envoyee' | 'vue' | 'payee' | 'en_retard' | 'annulee';

export interface Invoice {
  _id: string;
  numero: string;
  client: Client | string;
  objet?: string;
  dateEmission: string;
  dateEcheance?: string;
  items: Item[];
  modeFacturation?: 'commerciale' | 'normalisee';
  remise?: number;
  tva: number;
  notes?: string;
  fraisSupportesPar?: 'utilisateur' | 'client';
  /** Devise du document (XOF par défaut) et taux figé : FCFA pour 1 unité de la devise. */
  devise?: string;
  tauxChange?: number;
  statut: InvoiceStatut;
  template?: string;
  owner: string;
  quote?: string;
  publicToken?: string;
  dateEnvoi?: string | null;
  dateVue?: string | null;
  totalHT?: number;
  totalTTC?: number;
  fiscalClient?: { nom?: string; ifu?: string; adresse?: string; contact?: string };
  fiscalisation?: {
    status?: 'non_emise' | 'submitting' | 'pending_confirmation' | 'confirming' | 'cancelling' | 'confirmed' | 'cancelled' | 'error' | 'unknown';
    environment?: 'test';
    invoiceType?: 'FV' | 'FA' | 'EV' | 'EA';
    aib?: '' | 'A' | 'B';
    reference?: string | null;
    expectedTotal?: number | null;
    dgiTotal?: number | null;
    uid?: string | null;
    codeMECeFDGI?: string | null;
    nim?: string | null;
    dateTime?: string | null;
    qrCode?: string | null;
    counters?: string | null;
    errorCode?: string | null;
    errorDesc?: string | null;
  };
  createdAt?: string;
}

export type QuoteStatut =
  | 'brouillon' | 'envoye' | 'accepte' | 'refuse' | 'expire';

export interface Quote {
  _id: string;
  numero: string;
  client: Client | string;
  objet?: string;
  dateEmission: string;
  dateExpiration?: string;
  items: Item[];
  remise?: number;
  tva: number;
  notes?: string;
  devise?: string;
  tauxChange?: number;
  template?: string;
  statut: QuoteStatut;
  owner: string;
  totalHT?: number;
  totalTTC?: number;
  createdAt?: string;
  publicToken?: string;
  dateEnvoi?: string;
  dateVue?: string;
  demandeInfo?: { message: string; date: string } | null;
  invoiceGeneree?: string | null;
  acceptation?: { signataire?: string; date?: string | null; ip?: string };
}

export type MethodePaiement =
  | 'especes' | 'mtn_money' | 'moov_money' | 'carte' | 'virement' | 'autre';

export type PaymentOrigine = 'manuel' | 'en_ligne';
export type PaymentStatut = 'en_attente' | 'complete' | 'echoue';

export interface Payment {
  _id: string;
  devise?: string;
  invoice: Invoice | string;
  montant: number;
  montantFacture?: number | null;
  montantClientPaye?: number | null;
  fraisPayin?: number;
  fraisPayoutProvisionnes?: number;
  fraisSupportesPar?: 'utilisateur' | 'client';
  montantNetUtilisateur?: number | null;
  methode: MethodePaiement;
  origine?: PaymentOrigine;
  statut?: PaymentStatut;
  date: string;
  reference?: string;
  note?: string;
  receiptNumber?: string;
  owner: string;
  createdAt?: string;
}

export interface DashboardData {
  totalFactures: number;
  chiffreAffaires: number;
  enAttente: number;
  enRetard: number;
  totalClients: number;
  totalPaye: number;
  soldeRetirable?: number;
  prochainReversement?: string | null;
  revenusMensuels?: { mois: string; total: number }[];
  topClients?: { nom: string; total: number }[];
  facturesRecentes: Invoice[];
  statistiquesAvancees: boolean;
}

export interface SubscriptionOption {
  duree: '1mois' | '6mois' | '1an';
  mois: number;
  prix: number;
}

export interface SubscriptionPlan {
  id: 'gratuit' | 'pro' | 'business';
  nom: string;
  accroche?: string;
  recommande?: boolean;
  prix?: number;
  avantages: string[];
  options?: SubscriptionOption[];
}

export interface ComparatifLigne {
  label: string;
  gratuit: string | boolean;
  pro: string | boolean;
  business: string | boolean;
}

export interface Permissions {
  plan: 'gratuit' | 'pro' | 'business';
  planNom: string;
  role: 'proprietaire' | 'admin' | 'collaborateur' | 'comptable';
  facturation: { limite: number | null; utilisees: number; illimitee: boolean };
  limites?: { devisMois: number | null; clients: number | null };
  peutUtiliserFacturationExpress: boolean;
  peutUtiliserLogoPersonnalise: boolean;
  peutUtiliserRelancesAutomatiques: boolean;
  peutVoirStatistiquesAvancees: boolean;
  peutGererStock: boolean;
  peutUtiliserFacturesRecurrentes: boolean;
  peutExporterComptabilite: boolean;
  peutGererEquipe: boolean;
  modelesFactureDisponibles: string[];
}

export interface TeamMember {
  id: string;
  nom: string;
  email: string;
  role: 'proprietaire' | 'admin' | 'collaborateur' | 'comptable';
  emailVerifie: boolean;
  dateAjout?: string;
  estActeur?: boolean;
}

export interface ActivityLogEntry {
  _id: string;
  acteurNom: string;
  action: string;
  ressource: string;
  details: string;
  createdAt: string;
}
