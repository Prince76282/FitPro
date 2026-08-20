import apiClient from './apiClient';
import { getApiErrorMessage } from './apiMappers';

export interface PaymentRequest {
  id: string;
  amount: number;
  currency: string;
  dueDate?: string;
  status: 'pending' | 'paid' | 'cancelled';
  notes?: string;
  createdAt: string;
  gymId: string;
  memberId: string;
  member?: { id: string; name: string; email: string };
  gym?: { id: string; name: string };
}

export interface TrainerPaymentRecord {
  id: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  notes?: string;
  status: string;
  period?: string;
  paidDate: string;
  createdAt: string;
  gymId: string;
  trainerId: string;
  trainer?: { id: string; name: string; email: string };
  gym?: { id: string; name: string };
}

export const paymentRequestService = {
  // Payment Requests
  async createRequest(data: { memberId: string; amount: number; dueDate?: string; notes?: string }): Promise<PaymentRequest> {
    try {
      const res = await apiClient.post('/payments/requests', data);
      return res.data as PaymentRequest;
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to create request')); }
  },

  async getGymRequests(): Promise<PaymentRequest[]> {
    try {
      const res = await apiClient.get('/payments/requests');
      return Array.isArray(res.data) ? res.data as PaymentRequest[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch requests')); }
  },

  async getMyRequests(): Promise<PaymentRequest[]> {
    try {
      const res = await apiClient.get('/payments/requests/mine');
      return Array.isArray(res.data) ? res.data as PaymentRequest[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch requests')); }
  },

  async cancelRequest(id: string): Promise<void> {
    try { await apiClient.patch(`/payments/requests/${id}/cancel`); }
    catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to cancel')); }
  },

  async markPaid(id: string): Promise<void> {
    try { await apiClient.patch(`/payments/requests/${id}/paid`); }
    catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to mark paid')); }
  },

  // Trainer Payments
  async payTrainer(data: { trainerId: string; amount: number; paymentMethod: string; notes?: string; period?: string }): Promise<TrainerPaymentRecord> {
    try {
      const res = await apiClient.post('/payments/trainer-payments', data);
      return res.data as TrainerPaymentRecord;
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to record trainer payment')); }
  },

  async getTrainerPayments(): Promise<TrainerPaymentRecord[]> {
    try {
      const res = await apiClient.get('/payments/trainer-payments');
      return Array.isArray(res.data) ? res.data as TrainerPaymentRecord[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch trainer payments')); }
  },

  async getMyTrainerPayments(): Promise<TrainerPaymentRecord[]> {
    try {
      const res = await apiClient.get('/payments/trainer-payments/mine');
      return Array.isArray(res.data) ? res.data as TrainerPaymentRecord[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch payments')); }
  },
};
