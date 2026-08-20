import apiClient from './apiClient';
import { Meal, DailyNutrition } from '../types';
import { getApiErrorMessage, mapApiDailyNutrition, mapApiMeal } from './apiMappers';

const buildMealPayload = (meal: Partial<Meal>) => ({
  date: meal.date,
  mealType: meal.mealType,
  foodName: meal.name,
  quantity: '1 serving',
  calories: meal.calories,
  protein: meal.protein ?? 0,
  carbs: meal.carbs ?? 0,
  fat: meal.fats ?? 0,
  notes: meal.notes,
  imageUrl: meal.imageUrl,
});

export const dietService = {
  async addMeal(meal: Omit<Meal, 'id' | 'createdAt' | 'userId'>): Promise<Meal> {
    try {
      const response = await apiClient.post('/diet/meals', buildMealPayload(meal));
      return mapApiMeal(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to add meal'));
    }
  },

  async getMealsByDate(date: string): Promise<Meal[]> {
    try {
      const response = await apiClient.get('/diet/meals', {
        params: { date },
      });
      return Array.isArray(response.data)
        ? response.data.map((meal) => mapApiMeal(meal as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch meals'));
    }
  },

  async getDailyNutrition(date: string): Promise<DailyNutrition> {
    try {
      const response = await apiClient.get('/diet/nutrition', {
        params: { date },
      });
      return mapApiDailyNutrition(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch nutrition summary'));
    }
  },

  async updateMeal(mealId: string, updates: Partial<Meal>): Promise<Meal> {
    try {
      const response = await apiClient.put(`/diet/meals/${mealId}`, buildMealPayload(updates));
      return mapApiMeal(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update meal'));
    }
  },

  async deleteMeal(mealId: string): Promise<void> {
    try {
      await apiClient.delete(`/diet/meals/${mealId}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete meal'));
    }
  },

  async setDailyGoals(goals: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  }): Promise<void> {
    try {
      await apiClient.post('/diet/goals', goals);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update nutrition goals'));
    }
  },
};
