import api from './axiosConfig';
import type { Client, Paginated } from '../types';

export const getClients = (params?: { page?: number; limit?: number; q?: string }) =>
  api.get<Paginated<Client>>('/clients', { params });

// Pour les listes déroulantes (formulaire facture/devis) : un plus grand
// lot en une fois plutôt qu'une pagination, pour garder le choix simple.
// Limite technique de l'API : 100. Au-delà, un sélecteur avec recherche
// serait nécessaire — non couvert par cette pagination basique.
export const getAllClients = () =>
  api.get<Paginated<Client>>('/clients', { params: { limit: 100 } });

export const getClient = (id: string) => api.get<Client>(`/clients/${id}`);
export const createClient = (data: Partial<Client>) => api.post<Client>('/clients', data);
export const updateClient = (id: string, data: Partial<Client>) => api.put<Client>(`/clients/${id}`, data);
export const deleteClient = (id: string) => api.delete(`/clients/${id}`);

export type Fiabilite = 'nouveau' | 'bonne' | 'moyenne' | 'a_surveiller';

export interface ClientHistorique {
  client: Client;
  synthese: {
    nombreFactures: number;
    nombreSoldees: number;
    totalFacture: number;
    totalPaye: number;
    totalReste: number;
    nombreEnRetard: number;
    delaiMoyenJours: number | null;
    tauxPonctualite: number | null;
    fiabilite: Fiabilite;
    lignes: {
      _id: string;
      numero: string;
      statut: string;
      dateEmission: string;
      dateEcheance?: string;
      devise?: string;
      totalDu: number;
      paye: number;
      reste: number;
    }[];
  };
  paiements: { _id: string; date: string; devise?: string; montant: number; methode: string; origine: string; invoice: string; factureNumero: string }[];
  devis: { _id: string; numero: string; statut: string; dateEmission: string }[];
}

export const getClientHistorique = (id: string) => api.get<ClientHistorique>(`/clients/${id}/historique`);

export interface ClientImportReport {
  dryRun: boolean;
  total: number;
  aCreer: number;
  crees: number;
  doublons: { ligne: number; nom: string; raison: string }[];
  erreurs: { ligne: number; message: string }[];
  avertissements: { ligne: number; nom: string; message: string }[];
  ignoresLimite: number;
  vides: number;
  limitePlan: number | null;
}
export const importClients = (rows: Record<string, string>[], dryRun: boolean) =>
  api.post<ClientImportReport>('/clients/import', { rows, dryRun });
