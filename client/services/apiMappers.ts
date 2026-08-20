import { AxiosError } from 'axios';
import {
  DailyGoal,
  DailyNutrition,
  Meal,
  Member,
  ProgressEntry,
  Trainer,
  User,
  UserRole,
} from '../types';

type ApiErrorResponse = {
  error?: string;
  message?: string;
};

const DEFAULT_DATE = new Date().toISOString();

const toIsoString = (value?: string | Date | null) => {
  if (!value) {
    return DEFAULT_DATE;
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? DEFAULT_DATE : parsedDate.toISOString();
};

const normalizeUserRole = (role?: string): UserRole => {
  const normalizedRole = role?.toLowerCase();

  switch (normalizedRole) {
    case 'member':
    case 'trainer':
    case 'owner':
    case 'admin':
    case 'independent':
      return normalizedRole;
    default:
      return 'independent';
  }
};

const normalizeMealType = (mealType?: string): Meal['mealType'] => {
  switch (mealType) {
    case 'breakfast':
    case 'lunch':
    case 'dinner':
    case 'snack':
      return mealType;
    default:
      return 'snack';
  }
};

const normalizeMembershipStatus = (status?: string): Member['membershipStatus'] => {
  switch (status?.toLowerCase()) {
    case 'active':
      return 'active';
    case 'suspended':
      return 'suspended';
    default:
      return 'inactive';
  }
};

const normalizeMembershipType = (membershipType?: string): Member['membershipType'] => {
  switch (membershipType?.toLowerCase()) {
    case 'premium':
    case 'vip':
      return membershipType.toLowerCase() as Member['membershipType'];
    default:
      return 'basic';
  }
};

const buildDailyGoal = (rawGoal?: Record<string, unknown> | null): DailyGoal => ({
  calories: Number(rawGoal?.calories ?? rawGoal?.goalCalories ?? 2000),
  protein: Number(rawGoal?.protein ?? rawGoal?.goalProtein ?? 150),
  carbs: Number(rawGoal?.carbs ?? rawGoal?.goalCarbs ?? 250),
  fats: Number(rawGoal?.fats ?? rawGoal?.goalFats ?? 65),
});

export const getApiErrorMessage = (error: unknown, fallbackMessage: string): string => {
  const axiosError = error as AxiosError<ApiErrorResponse>;
  return (
    axiosError.response?.data?.error ??
    axiosError.response?.data?.message ??
    (error instanceof Error ? error.message : fallbackMessage)
  );
};

export const mapApiUser = (rawUser: Record<string, any>): User => ({
  id: String(rawUser.id ?? ''),
  email: String(rawUser.email ?? ''),
  name: String(rawUser.name ?? 'FitVerse User'),
  phone: rawUser.phone ?? undefined,
  role: normalizeUserRole(rawUser.role),
  gymId: rawUser.gymId ?? undefined,
  profileImage: rawUser.profileImage ?? undefined,
  fitnessGoal: rawUser.fitnessGoal ?? undefined,
  targetWeight: rawUser.targetWeight != null ? Number(rawUser.targetWeight) : undefined,
  height: rawUser.height != null ? Number(rawUser.height) : undefined,
  weight: rawUser.weight != null ? Number(rawUser.weight) : undefined,
  age: rawUser.age != null ? Number(rawUser.age) : undefined,
  gender: rawUser.gender ?? undefined,
  activityLevel: rawUser.activityLevel ?? undefined,
  goalCalories: rawUser.goalCalories != null ? Number(rawUser.goalCalories) : undefined,
  goalProtein: rawUser.goalProtein != null ? Number(rawUser.goalProtein) : undefined,
  goalCarbs: rawUser.goalCarbs != null ? Number(rawUser.goalCarbs) : undefined,
  goalFats: rawUser.goalFats != null ? Number(rawUser.goalFats) : undefined,
  createdAt: toIsoString(rawUser.createdAt),
  updatedAt: toIsoString(rawUser.updatedAt ?? rawUser.createdAt),
});

export const mapApiMeal = (rawMeal: Record<string, any>): Meal => ({
  id: String(rawMeal.id ?? ''),
  userId: String(rawMeal.userId ?? ''),
  name: String(rawMeal.name ?? rawMeal.foodName ?? ''),
  calories: Number(rawMeal.calories ?? 0),
  protein: Number(rawMeal.protein ?? 0),
  carbs: Number(rawMeal.carbs ?? 0),
  fats: Number(rawMeal.fats ?? rawMeal.fat ?? 0),
  date: toIsoString(rawMeal.date),
  mealType: normalizeMealType(rawMeal.mealType),
  imageUrl: rawMeal.imageUrl ?? undefined,
  notes: rawMeal.notes ?? undefined,
  createdAt: toIsoString(rawMeal.createdAt),
});

export const mapApiDailyNutrition = (rawNutrition: Record<string, any>): DailyNutrition => ({
  date: String(rawNutrition.date ?? new Date().toISOString().split('T')[0]),
  totalCalories: Number(rawNutrition.totalCalories ?? 0),
  totalProtein: Number(rawNutrition.totalProtein ?? 0),
  totalCarbs: Number(rawNutrition.totalCarbs ?? 0),
  totalFats: Number(rawNutrition.totalFats ?? 0),
  meals: Array.isArray(rawNutrition.meals)
    ? rawNutrition.meals.map(mapApiMeal)
    : Array.isArray(rawNutrition.entries)
      ? rawNutrition.entries.map(mapApiMeal)
      : [],
  dailyGoal: buildDailyGoal(
    (rawNutrition.dailyGoal ?? rawNutrition.goals) as Record<string, unknown>
  ),
});

export const mapApiProgressEntry = (rawEntry: Record<string, any>): ProgressEntry => ({
  id: String(rawEntry.id ?? ''),
  userId: String(rawEntry.userId ?? ''),
  date: toIsoString(rawEntry.date),
  weight: Number(rawEntry.weight ?? 0),
  measurements: {
    chest: rawEntry.measurements?.chest ?? rawEntry.chestMeasurement ?? undefined,
    waist: rawEntry.measurements?.waist ?? rawEntry.waistMeasurement ?? undefined,
    hips: rawEntry.measurements?.hips ?? rawEntry.hipsMeasurement ?? undefined,
    biceps: rawEntry.measurements?.biceps ?? rawEntry.armMeasurement ?? undefined,
    thighs: rawEntry.measurements?.thighs ?? rawEntry.thighMeasurement ?? undefined,
    calves: rawEntry.measurements?.calves ?? undefined,
    neck: rawEntry.measurements?.neck ?? undefined,
  },
  bodyFatPercentage: rawEntry.bodyFatPercentage ?? undefined,
  notes: rawEntry.notes ?? undefined,
  photos: Array.isArray(rawEntry.photos) ? rawEntry.photos : [],
  createdAt: toIsoString(rawEntry.createdAt),
});

export const mapApiMember = (rawMember: Record<string, any>): Member => ({
  id: String(rawMember.id ?? ''),
  userId: String(rawMember.userId ?? rawMember.user?.id ?? rawMember.member?.id ?? ''),
  gymId: String(rawMember.gymId ?? rawMember.gym?.id ?? ''),
  joinDate: toIsoString(rawMember.joinDate ?? rawMember.assignedAt ?? rawMember.createdAt),
  membershipStatus: normalizeMembershipStatus(rawMember.status ?? rawMember.membershipStatus),
  membershipType: normalizeMembershipType(rawMember.membershipType),
  feesPaid: rawMember.feesPaid ?? Boolean(rawMember.feePaidUntil),
  nextDueDate: rawMember.nextPaymentDue ?? rawMember.feePaidUntil ?? undefined,
  assignedTrainer: rawMember.trainerId ?? undefined,
  name: rawMember.name ?? rawMember.user?.name ?? rawMember.member?.name ?? undefined,
  email: rawMember.email ?? rawMember.user?.email ?? rawMember.member?.email ?? undefined,
  phone: rawMember.phone ?? rawMember.user?.phone ?? rawMember.member?.phone ?? undefined,
});

export const mapApiTrainer = (rawTrainer: Record<string, any>): Trainer => ({
  // Handles both flat user shape { id, name, email } and nested { trainer: { id, name } }
  id: String(rawTrainer.id ?? rawTrainer.trainer?.id ?? ''),
  userId: String(rawTrainer.userId ?? rawTrainer.id ?? rawTrainer.trainer?.id ?? ''),
  gymId: String(rawTrainer.gymId ?? ''),
  specialization: Array.isArray(rawTrainer.specialization) ? rawTrainer.specialization : [],
  assignedMembers: Array.isArray(rawTrainer.assignedMembers) ? rawTrainer.assignedMembers : [],
  joinDate: toIsoString(rawTrainer.joinDate ?? rawTrainer.assignedAt ?? rawTrainer.createdAt),
  isActive: rawTrainer.isActive ?? true,
  name: rawTrainer.name ?? rawTrainer.trainer?.name ?? undefined,
  email: rawTrainer.email ?? rawTrainer.trainer?.email ?? undefined,
  phone: rawTrainer.phone ?? rawTrainer.trainer?.phone ?? undefined,
});
