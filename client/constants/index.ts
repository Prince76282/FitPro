export * from './theme';
export * from './exercises';

export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api',
  TIMEOUT: 10000,
};

export const AUTH_ENDPOINTS = {
  LOGIN: '/auth/login',
  SIGNUP: '/auth/register',
  LOGOUT: '/auth/logout',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  REFRESH_TOKEN: '/auth/refresh-token',
};

export const DIET_ENDPOINTS = {
  MEALS: '/diet/meals',
  NUTRITION: '/diet/nutrition',
  GOALS: '/diet/goals',
};

export const PROGRESS_ENDPOINTS = {
  ENTRIES: '/progress/entries',
  STATS: '/progress/stats',
};

export const GYM_ENDPOINTS = {
  MEMBERS: '/gym/members',
  TRAINERS: '/gym/trainers',
  FEES: '/gym/fees',
  PAYMENTS: '/gym/payments',
};

export const AI_ENDPOINTS = {
  SUGGESTIONS: '/ai/suggestions',
  ANALYZE_FOOD: '/ai/analyze-food',
  WORKOUT_SUGGESTIONS: '/ai/workout-suggestions',
};

// Constants
export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export const USER_ROLES = ['independent', 'member', 'trainer', 'owner'] as const;

// export const TEMP_ACCESS_ACCOUNTS = [
//   {
//     label: 'Owner',
//     email: 'owner@FitVerse.com',
//     password: 'Password123',
//   },
//   {
//     label: 'Trainer',
//     email: 'trainer@FitVerse.com',
//     password: 'Password123',
//   },
//   {
//     label: 'Member',
//     email: 'member@FitVerse.com',
//     password: 'Password123',
//   },
//   {
//     label: 'Independent',
//     email: 'independent@FitVerse.com',
//     password: 'Password123',
//   },
// ] as const;

export const MEMBERSHIP_TYPES = ['basic', 'premium', 'vip'] as const;

export const MEMBERSHIP_STATUS = ['active', 'inactive', 'suspended'] as const;

export const EXERCISE_EXPERIENCE = ['beginner', 'intermediate', 'advanced'] as const;

export const PAYMENT_METHODS = ['cash', 'card', 'transfer'] as const;

export const PAYMENT_STATUS = ['pending', 'completed', 'failed'] as const;

export const BILLING_CYCLES = ['monthly', 'quarterly', 'yearly'] as const;
