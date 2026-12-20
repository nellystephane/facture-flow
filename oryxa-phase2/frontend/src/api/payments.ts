import api, { API_BASE_URL } from './axiosConfig';
import type { Payment, Paginated } from '../types';

export const getPayments = (params?: { invoice?: string; q?: string; page?: number; limit?: number }) =>
  api.get<Paginated<Payment>>('/payments', { params });

export interface PaymentsStats {
  totalEncaisse: number;
  nombrePaiements: number;
  methodePlusFrequente: Payment['methode'] | null;
}
export const getPaymentsStats = () => api.get<PaymentsStats>('/payments/stats');

export const createPayment = (data: Partial<Payment>) =>
  api.post<Payment & { emailEnvoye?: boolean; emailErreur?: string | null }>('/payments', data);

export const deletePayment = (id: string) => api.delete(`/payments/${id}`);

// Reçu PDF téléchargeable (compte connecté)
export const paymentReceiptUrl = (paymentId: string) => `${API_BASE_URL}/payments/${paymentId}/recu`;

// ---- Rapprochement d'un relevé Mobile Money / banque ----
export interface ReleveCandidat { invoice: string; numero: string; reste: number; client: string; score: number; raisons: string[] }
export interface ReleveResultat { index: number; key: string; statut: 'propose' | 'a_verifier' | 'aucune' | 'deja_importe'; candidats: ReleveCandidat[] }
export const analyseReleve = (lignes: { date: string; libelle: string; montant: number; reference: string }[]) =>
  api.post<{ resultats: ReleveResultat[]; facturesOuvertes: number }>('/payments/reconcile/analyse', { lignes });
export const confirmerReleve = (rapprochements: { invoice: string; montant: number; methode: string; date?: string; libelle: string; key: string }[]) =>
  api.post<{ crees: { index: number; payment: string; facture: string }[]; erreurs: { index: number; message: string }[] }>('/payments/reconcile/confirm', { rapprochements });
