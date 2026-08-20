import apiClient from './apiClient';

export interface AIFoodSuggestion {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  reason: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export const aiService = {
  async getSuggestions(
    currentCalories: number,
    dailyGoal: number,
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  ): Promise<AIFoodSuggestion[]> {
    const response = await apiClient.post<AIFoodSuggestion[]>('/ai/suggestions', {
      currentCalories,
      dailyGoal,
      mealType,
    });
    return response.data;
  },

  async analyzeFoodImage(imageUri: string): Promise<{
    foodName: string;
    estimatedCalories: number;
    confidence: number;
  }> {
    const formData = new FormData();
    formData.append('image', {
      uri: imageUri,
      type: 'image/jpeg',
      name: `food-${Date.now()}.jpg`,
    } as any);

    const response = await apiClient.post<{
      foodName: string;
      estimatedCalories: number;
      confidence: number;
    }>('/ai/analyze-food', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  async getWorkoutSuggestions(
    experience: 'beginner' | 'intermediate' | 'advanced',
    goals: string[]
  ): Promise<any> {
    const response = await apiClient.post('/ai/workout-suggestions', {
      experience,
      goals,
    });
    return response.data;
  },
};
