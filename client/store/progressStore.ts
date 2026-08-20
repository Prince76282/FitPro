import { create } from 'zustand';
import { ProgressStore, ProgressEntry, ProgressStats } from '../types';
import { progressService } from '../services';

export const useProgressStore = create<ProgressStore>((set, get) => ({
  entries: [],
  stats: null,
  isLoading: false,
  error: null,

  addEntry: async (entry: Omit<ProgressEntry, 'id' | 'createdAt' | 'userId'>) => {
    set({ isLoading: true, error: null });
    try {
      const newEntry = await progressService.addEntry(entry);
      const entries = get().entries;
      set({ entries: [...entries, newEntry], isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to add entry', isLoading: false });
      throw error;
    }
  },

  fetchEntries: async (startDate?: string, endDate?: string) => {
    set({ isLoading: true, error: null });
    try {
      const entries = await progressService.getEntries(startDate, endDate);
      set({ entries, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch entries', isLoading: false });
      throw error;
    }
  },

  calculateStats: () => {
    const entries = get().entries;
    if (entries.length === 0) {
      set({ stats: null });
      return;
    }

    const sortedByDate = [...entries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const startDate = sortedByDate[0].date;
    const endDate = sortedByDate[sortedByDate.length - 1].date;
    const startWeight = sortedByDate[0].weight;
    const currentWeight = sortedByDate[sortedByDate.length - 1].weight;
    const weightChange = currentWeight - startWeight;
    const weightChangePercentage = (weightChange / startWeight) * 100;

    const daysDiff = Math.ceil(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const weeks = Math.max(1, daysDiff / 7);
    const averageWeeklyChange = weightChange / weeks;

    const stats: ProgressStats = {
      startDate,
      endDate,
      startWeight,
      currentWeight,
      weightChange,
      weightChangePercentage,
      entries: sortedByDate,
      averageWeeklyChange,
    };

    set({ stats });
  },

  deleteEntry: async (entryId: string) => {
    set({ isLoading: true, error: null });
    try {
      await progressService.deleteEntry(entryId);
      const entries = get().entries.filter((e) => e.id !== entryId);
      set({ entries, isLoading: false });
      get().calculateStats();
    } catch (error: any) {
      set({ error: error.message || 'Failed to delete entry', isLoading: false });
      throw error;
    }
  },
}));
