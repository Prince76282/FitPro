import apiClient from './apiClient';
import { WorkoutEntry } from '../types';
import { getApiErrorMessage } from './apiMappers';

const mapApiWorkout = (raw: Record<string, any>): WorkoutEntry => ({
  id: String(raw.id ?? ''),
  userId: String(raw.userId ?? ''),
  date: raw.date ? new Date(raw.date).toISOString() : new Date().toISOString(),
  exerciseName: String(raw.exerciseName ?? ''),
  sets: Number(raw.sets ?? 0),
  reps: Number(raw.reps ?? 0),
  weight: raw.weight !== null && raw.weight !== undefined ? Number(raw.weight) : undefined,
  duration: raw.duration !== null && raw.duration !== undefined ? Number(raw.duration) : undefined,
  intensity: raw.intensity ?? undefined,
  notes: raw.notes ?? undefined,
  createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString(),
});

export const workoutService = {
  async addEntry(entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'userId'>): Promise<WorkoutEntry> {
    try {
      const response = await apiClient.post('/workout/entries', {
        ...entry,
        date: entry.date,
      });
      return mapApiWorkout(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to add workout'));
    }
  },

  async getEntries(date?: string): Promise<WorkoutEntry[]> {
    try {
      const params = date ? { date } : {};
      const response = await apiClient.get('/workout/entries', { params });
      return Array.isArray(response.data)
        ? response.data.map((e) => mapApiWorkout(e as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch workouts'));
    }
  },

  async deleteEntry(id: string): Promise<void> {
    try {
      await apiClient.delete(`/workout/entries/${id}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete workout'));
    }
  },
};
