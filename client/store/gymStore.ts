import { create } from 'zustand';
import { GymStore, GymInfo, Member, MemberPayment } from '../types';
import { gymService } from '../services';

export const useGymStore = create<GymStore>((set, get) => ({
  gym: null,
  members: [],
  trainers: [],
  fees: [],
  payments: [],
  isLoading: false,
  error: null,

  setGym: (gym: GymInfo) => set({ gym }),

  fetchMyGym: async () => {
    set({ isLoading: true, error: null });
    try {
      const gym = await gymService.getMyGym();
      set({ gym, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch gym', isLoading: false });
      throw error;
    }
  },

  fetchMembers: async (gymId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const members = await gymService.getMembers(gymId);
      set({ members, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch members', isLoading: false });
      throw error;
    }
  },

  fetchTrainers: async (gymId?: string) => {
    set({ isLoading: true, error: null });
    try {
      if (!gymId) { set({ trainers: [], isLoading: false }); return; }
      const trainers = await gymService.getTrainers(gymId);
      set({ trainers, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch trainers', isLoading: false });
      throw error;
    }
  },

  fetchAllPayments: async () => {
    set({ isLoading: true, error: null });
    try {
      const payments = await gymService.getAllPayments();
      set({ payments, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch payments', isLoading: false });
      throw error;
    }
  },

  addMember: async (gymId: string, userId: string) => {
    set({ isLoading: true, error: null });
    try {
      const newMember = await gymService.addMember(gymId, userId);
      set((state) => ({ members: [...state.members, newMember], isLoading: false }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to add member', isLoading: false });
      throw error;
    }
  },

  removeMember: async (memberId: string) => {
    set({ isLoading: true, error: null });
    try {
      await gymService.removeMember(memberId);
      set((state) => ({
        members: state.members.filter((m) => m.id !== memberId),
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to remove member', isLoading: false });
      throw error;
    }
  },

  addTrainer: async (gymId: string, userId: string) => {
    set({ isLoading: true, error: null });
    try {
      const newTrainer = await gymService.addTrainer(gymId, userId);
      set((state) => ({ trainers: [...state.trainers, newTrainer], isLoading: false }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to add trainer', isLoading: false });
      throw error;
    }
  },

  removeTrainer: async (gymId: string, trainerId: string) => {
    set({ isLoading: true, error: null });
    try {
      await gymService.removeTrainer(gymId, trainerId);
      set((state) => ({ trainers: state.trainers.filter((t) => t.id !== trainerId), isLoading: false }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to remove trainer', isLoading: false });
      throw error;
    }
  },

  assignTrainer: async (gymId: string, trainerId: string, memberId: string) => {
    set({ isLoading: true, error: null });
    try {
      await gymService.assignTrainer(gymId, trainerId, memberId);
      set({ isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to assign trainer', isLoading: false });
      throw error;
    }
  },

  createGym: async (data: Partial<GymInfo>) => {
    set({ isLoading: true, error: null });
    try {
      const gym = await gymService.createGym(data);
      set({ gym, isLoading: false });
      return gym;
    } catch (error: any) {
      set({ error: error.message || 'Failed to create gym', isLoading: false });
      throw error;
    }
  },

  updateGym: async (gymId: string, data: Partial<GymInfo>) => {
    set({ isLoading: true, error: null });
    try {
      const gym = await gymService.updateGym(gymId, data);
      set({ gym, isLoading: false });
      return gym;
    } catch (error: any) {
      set({ error: error.message || 'Failed to update gym', isLoading: false });
      throw error;
    }
  },
}));
