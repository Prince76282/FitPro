export interface WorkoutEntry {
  id: string;
  userId: string;
  date: string;
  exerciseName: string;
  sets: number;
  reps: number;
  weight?: number;
  duration?: number;
  intensity?: 'low' | 'medium' | 'high';
  notes?: string;
  createdAt: string;
}

export interface WorkoutStore {
  entries: WorkoutEntry[];
  isLoading: boolean;
  error: string | null;
  addEntry: (entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  fetchEntries: (date?: string) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
}
