import { create } from 'zustand';
import { DietStore, Meal, DailyGoal } from '../types';
import { dietService } from '../services';

export const useDietStore = create<DietStore>((set, get) => ({
  meals: [],
  dailyGoals: {
    calories: 2000,
    protein: 150,
    carbs: 250,
    fats: 65,
  },
  isLoading: false,
  error: null,

  addMeal: async (meal: Omit<Meal, 'id' | 'createdAt' | 'userId'>) => {
    set({ isLoading: true, error: null });
    try {
      const newMeal = await dietService.addMeal(meal);
      const meals = get().meals;
      set({ meals: [...meals, newMeal], isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to add meal', isLoading: false });
      throw error;
    }
  },

  removeMeal: async (mealId: string) => {
    set({ isLoading: true, error: null });
    try {
      await dietService.deleteMeal(mealId);
      const meals = get().meals.filter((m) => m.id !== mealId);
      set({ meals, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to remove meal', isLoading: false });
      throw error;
    }
  },

  fetchMeals: async (date: string) => {
    set({ isLoading: true, error: null });
    try {
      const meals = await dietService.getMealsByDate(date);
      set({ meals, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch meals', isLoading: false });
      throw error;
    }
  },

  updateGoals: async (goals: DailyGoal) => {
    set({ isLoading: true, error: null });
    try {
      await dietService.setDailyGoals(goals);
      set({ dailyGoals: goals, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to update goals', isLoading: false });
      throw error;
    }
  },
}));
