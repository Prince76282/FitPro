export interface ProgressEntry {
  id: string;
  userId: string;
  date: string;
  weight: number; // in kg
  measurements?: Measurements;
  bodyFatPercentage?: number;
  notes?: string;
  photos?: string[];
  createdAt: string;
}

export interface Measurements {
  chest?: number;
  waist?: number;
  hips?: number;
  biceps?: number;
  thighs?: number;
  calves?: number;
  neck?: number;
}

export interface ProgressStats {
  startDate: string;
  endDate: string;
  startWeight: number;
  currentWeight: number;
  weightChange: number;
  weightChangePercentage: number;
  entries: ProgressEntry[];
  averageWeeklyChange: number;
}

export interface ProgressStore {
  entries: ProgressEntry[];
  stats: ProgressStats | null;
  isLoading: boolean;
  error: string | null;
  addEntry: (entry: Omit<ProgressEntry, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  fetchEntries: (startDate?: string, endDate?: string) => Promise<void>;
  calculateStats: () => void;
  deleteEntry: (entryId: string) => Promise<void>;
}
