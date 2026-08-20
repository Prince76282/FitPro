import { useDietStore } from '../store';

export const useDiet = () => {
  const store = useDietStore();

  return {
    meals: store.meals,
    dailyGoals: store.dailyGoals,
    isLoading: store.isLoading,
    error: store.error,
    addMeal: store.addMeal,
    removeMeal: store.removeMeal,
    fetchMeals: store.fetchMeals,
    updateGoals: store.updateGoals,
  };
};
