export const formatDate = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatTime = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDateTime = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getDateRange = (days: number): { start: string; end: string } => {
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
};

export const calculateBMI = (weight: number, height: number): number => {
  // height in cm
  const heightInMeters = height / 100;
  return Math.round((weight / (heightInMeters * heightInMeters)) * 10) / 10;
};

export const calculateCaloriesNeeded = (
  weight: number,
  height: number,
  age: number,
  gender: 'male' | 'female',
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'very' | 'extreme'
): number => {
  // Mifflin-St Jeor Equation
  let bmr = 0;

  if (gender === 'male') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }

  const activityFactors: Record<typeof activityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    very: 1.725,
    extreme: 1.9,
  };

  return Math.round(bmr * activityFactors[activityLevel]);
};

export const convertToPounds = (kg: number): number => {
  return Math.round(kg * 2.20462 * 10) / 10;
};

export const convertToKg = (lbs: number): number => {
  return Math.round(lbs * 0.453592 * 10) / 10;
};

export const convertCmToInches = (cm: number): number => {
  return Math.round(cm * 0.393701 * 10) / 10;
};

export const convertInchesToCm = (inches: number): number => {
  return Math.round(inches * 2.54 * 10) / 10;
};
