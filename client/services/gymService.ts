import apiClient from './apiClient';
import { Member, Trainer, MemberPayment, GymInfo, UserSearchResult } from '../types';
import { getApiErrorMessage, mapApiMember, mapApiTrainer } from './apiMappers';

const mapApiGym = (raw: Record<string, any>): GymInfo => ({
  id: String(raw.id ?? ''),
  name: String(raw.name ?? ''),
  address: raw.address ?? undefined,
  phone: raw.phone ?? undefined,
  email: raw.email ?? undefined,
  location: raw.location ?? undefined,
  feeAmount: raw.feeAmount != null ? Number(raw.feeAmount) : undefined,
  feeCurrency: String(raw.feeCurrency ?? 'USD'),
  feeBillingCycle: String(raw.feeBillingCycle ?? 'monthly'),
  feeDueDay: raw.feeDueDay != null ? Number(raw.feeDueDay) : undefined,
  logo: raw.logo ?? undefined,
  description: raw.description ?? undefined,
  equipment: Array.isArray(raw.equipment) ? raw.equipment : [],
  upiId: raw.upiId ?? undefined,
  ownerId: String(raw.ownerId ?? ''),
  createdAt: raw.createdAt ?? new Date().toISOString(),
});

const mapApiPayment = (raw: Record<string, any>): MemberPayment => ({
  id: String(raw.id ?? ''),
  memberId: String(raw.memberId ?? ''),
  gymId: raw.gymId ?? undefined,
  amount: Number(raw.amount ?? 0),
  paymentDate: raw.paymentDate ?? raw.createdAt ?? new Date().toISOString(),
  paymentMethod: (['cash', 'card', 'transfer'].includes(raw.paymentMethod)
    ? raw.paymentMethod
    : 'cash') as MemberPayment['paymentMethod'],
  status: (['pending', 'completed', 'failed'].includes(raw.status)
    ? raw.status
    : 'completed') as MemberPayment['status'],
  dueDate: raw.dueDate ?? raw.paymentDate ?? new Date().toISOString(),
  notes: raw.notes ?? undefined,
  memberName: raw.member?.name ?? raw.memberName ?? undefined,
});

export const gymService = {
  // Gym CRUD
  async getMyGym(): Promise<GymInfo | null> {
    try {
      const response = await apiClient.get('/gym/my-gym');
      return response.data ? mapApiGym(response.data as Record<string, any>) : null;
    } catch (error: any) {
      if (error?.response?.status === 404) return null;
      throw new Error(getApiErrorMessage(error, 'Failed to fetch gym'));
    }
  },

  async createGym(data: Partial<GymInfo>): Promise<GymInfo> {
    try {
      const response = await apiClient.post('/gym/gyms', data);
      return mapApiGym(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create gym'));
    }
  },

  async updateGym(gymId: string, data: Partial<GymInfo>): Promise<GymInfo> {
    try {
      const response = await apiClient.put(`/gym/gyms/${gymId}`, data);
      return mapApiGym(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update gym'));
    }
  },

  async getGym(gymId: string): Promise<GymInfo> {
    try {
      const response = await apiClient.get(`/gym/gyms/${gymId}`);
      return mapApiGym(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch gym'));
    }
  },

  // Member Management
  async getMembers(gymId?: string): Promise<Member[]> {
    try {
      if (gymId) {
        const response = await apiClient.get(`/gym/gyms/${gymId}/members`);
        return Array.isArray(response.data)
          ? response.data.map((m) => mapApiMember(m as Record<string, any>))
          : [];
      }
      // trainer: get own assigned members
      const response = await apiClient.get('/trainer/members');
      return Array.isArray(response.data)
        ? response.data.map((m) => mapApiMember(m as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch members'));
    }
  },

  async addMember(gymId: string, userId: string): Promise<Member> {
    try {
      const response = await apiClient.post(`/gym/gyms/${gymId}/members`, { userId });
      return mapApiMember(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to add member'));
    }
  },

  async removeMember(memberId: string): Promise<void> {
    try {
      await apiClient.delete(`/gym/members/${memberId}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to remove member'));
    }
  },

  async searchUsers(query: string): Promise<UserSearchResult[]> {
    try {
      const response = await apiClient.get('/gym/search-users', { params: { q: query } });
      return Array.isArray(response.data) ? response.data as UserSearchResult[] : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to search users'));
    }
  },

  // Trainer Management
  async getTrainers(gymId: string): Promise<Trainer[]> {
    try {
      const response = await apiClient.get(`/gym/gyms/${gymId}/trainers`);
      return Array.isArray(response.data)
        ? response.data.map((t) => mapApiTrainer(t as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch trainers'));
    }
  },

  async addTrainer(gymId: string, userId: string): Promise<Trainer> {
    try {
      const response = await apiClient.post(`/gym/gyms/${gymId}/trainers`, { userId });
      return mapApiTrainer(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to add trainer'));
    }
  },

  async removeTrainer(gymId: string, trainerId: string): Promise<void> {
    try {
      await apiClient.delete(`/gym/gyms/${gymId}/trainers/${trainerId}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to remove trainer'));
    }
  },

  async assignTrainer(gymId: string, trainerId: string, memberId: string): Promise<void> {
    try {
      await apiClient.post(`/gym/gyms/${gymId}/trainers/assign`, { trainerId, memberId });
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to assign trainer'));
    }
  },

  // Payment Management
  async getAllPayments(): Promise<MemberPayment[]> {
    try {
      const response = await apiClient.get('/gym/my-gym/payments');
      return Array.isArray(response.data)
        ? response.data.map((p) => mapApiPayment(p as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch payments'));
    }
  },

  async getMemberPayments(memberId: string): Promise<MemberPayment[]> {
    try {
      const response = await apiClient.get(`/gym/members/${memberId}/payments`);
      return Array.isArray(response.data)
        ? response.data.map((p) => mapApiPayment(p as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch member payments'));
    }
  },

  async recordPayment(
    gymId: string,
    memberId: string,
    amount: number,
    paymentMethod: string,
    notes?: string,
    paidUntil?: string,
  ): Promise<MemberPayment> {
    try {
      const response = await apiClient.post(`/gym/gyms/${gymId}/payments`, {
        memberId,
        amount,
        paymentMethod,
        notes,
        paidUntil,
      });
      return mapApiPayment(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to record payment'));
    }
  },

  // Trainer: view member fitness data
  async getMemberDiet(memberId: string): Promise<any[]> {
    try {
      const response = await apiClient.get(`/trainer/members/${memberId}/diet`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch member diet'));
    }
  },

  async getMemberProgress(memberId: string): Promise<any[]> {
    try {
      const response = await apiClient.get(`/trainer/members/${memberId}/progress`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch member progress'));
    }
  },
};
