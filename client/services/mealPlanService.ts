import apiClient from './apiClient';
import { getApiErrorMessage } from './apiMappers';

export interface MealPlanItem {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  notes?: string;
}

export interface MealPlan {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  meals: MealPlanItem[];
  createdById: string;
  memberId: string;
  gymId?: string;
  createdAt: string;
  createdBy?: { id: string; name: string; role: string };
  member?: { id: string; name: string; email: string };
}

export const mealPlanService = {
  async createPlan(data: {
    memberId: string; title: string; description?: string;
    targetDate?: string; meals: MealPlanItem[]; gymId?: string;
  }): Promise<MealPlan> {
    try {
      const res = await apiClient.post('/meal-plans', data);
      return res.data as MealPlan;
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to create meal plan')); }
  },

  async getMemberPlans(memberId: string): Promise<MealPlan[]> {
    try {
      const res = await apiClient.get(`/meal-plans/member/${memberId}`);
      return Array.isArray(res.data) ? res.data as MealPlan[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch meal plans')); }
  },

  async getMyPlans(): Promise<MealPlan[]> {
    try {
      const res = await apiClient.get('/meal-plans/mine');
      return Array.isArray(res.data) ? res.data as MealPlan[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch meal plans')); }
  },

  async deletePlan(planId: string): Promise<void> {
    try { await apiClient.delete(`/meal-plans/${planId}`); }
    catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to delete plan')); }
  },

  async generateAIPlan(memberId: string): Promise<any> {
    try {
      const res = await apiClient.post('/ai/meal-plan-for-member', { memberId });
      return res.data;
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to generate AI plan')); }
  },
};
