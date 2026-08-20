import { create } from 'zustand';
import { WorkoutStore, WorkoutEntry } from '../types';
import { workoutService } from '../services/workoutService';

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  entries: [],
  isLoading: false,
  error: null,

  addEntry: async (entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'userId'>) => {
    set({ isLoading: true, error: null });
    try {
      const newEntry = await workoutService.addEntry(entry);
      set({ entries: [newEntry, ...get().entries], isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to add workout', isLoading: false });
      throw error;
    }
  },

  fetchEntries: async (date?: string) => {
    set({ isLoading: true, error: null });
    try {
      const entries = await workoutService.getEntries(date);
      set({ entries, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch workouts', isLoading: false });
      throw error;
    }
  },

  deleteEntry: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await workoutService.deleteEntry(id);
      set({ entries: get().entries.filter((e) => e.id !== id), isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to delete workout', isLoading: false });
      throw error;
    }
  },
}));
