export interface Meal {
  id: string;
  userId: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  imageUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface DailyNutrition {
  date: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFats: number;
  meals: Meal[];
  dailyGoal: DailyGoal;
}

export interface DailyGoal {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  servingSize: string;
}

export interface DietStore {
  meals: Meal[];
  dailyGoals: DailyGoal;
  isLoading: boolean;
  error: string | null;
  addMeal: (meal: Omit<Meal, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  removeMeal: (mealId: string) => Promise<void>;
  fetchMeals: (date: string) => Promise<void>;
  updateGoals: (goals: DailyGoal) => Promise<void>;
}
