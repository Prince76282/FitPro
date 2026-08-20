export const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'] as const;
export type MuscleGroup = typeof MUSCLE_GROUPS[number];

export const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  Chest: '#FF6B00',
  Back: '#22C55E',
  Legs: '#A855F7',
  Shoulders: '#06B6D4',
  Arms: '#F59E0B',
  Core: '#EF4444',
};

export const MUSCLE_ICONS: Record<MuscleGroup, string> = {
  Chest: 'bullseye',
  Back: 'leaf',
  Legs: 'bolt',
  Shoulders: 'star',
  Arms: 'hand-rock-o',
  Core: 'circle-o',
};

export const EXERCISES: Record<MuscleGroup, string[]> = {
  Chest: ['Push Ups', 'Bench Press', 'Incline Press', 'Chest Fly', 'Cable Crossover', 'Dips'],
  Back: ['Pull Ups', 'Deadlift', 'Bent Over Row', 'Lat Pulldown', 'Seated Row', 'Face Pull'],
  Legs: ['Squats', 'Lunges', 'Leg Press', 'Romanian Deadlift', 'Calf Raises', 'Leg Curl', 'Leg Extension'],
  Shoulders: ['Shoulder Press', 'Lateral Raise', 'Front Raise', 'Arnold Press', 'Shrugs', 'Upright Row'],
  Arms: ['Bicep Curl', 'Hammer Curl', 'Tricep Dip', 'Tricep Pushdown', 'Skull Crushers', 'Preacher Curl'],
  Core: ['Plank', 'Crunches', 'Russian Twist', 'Leg Raises', 'Mountain Climbers', 'Ab Wheel', 'Side Plank'],
};

// All exercises flat list for lookup
const ALL_EXERCISES: Record<string, MuscleGroup> = {};
for (const [group, exs] of Object.entries(EXERCISES)) {
  for (const ex of exs) ALL_EXERCISES[ex.toLowerCase()] = group as MuscleGroup;
}

export const getMuscleGroup = (name: string): MuscleGroup =>
  ALL_EXERCISES[name.toLowerCase()] ?? 'Core';
