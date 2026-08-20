import apiClient from './apiClient';
import { ProgressEntry, ProgressStats } from '../types';
import { getApiErrorMessage, mapApiProgressEntry } from './apiMappers';

const buildProgressPayload = (entry: Partial<ProgressEntry>) => ({
  date: entry.date,
  weight: entry.weight,
  bodyFatPercentage: entry.bodyFatPercentage,
  chestMeasurement: entry.measurements?.chest,
  waistMeasurement: entry.measurements?.waist,
  hipsMeasurement: entry.measurements?.hips,
  armMeasurement: entry.measurements?.biceps,
  thighMeasurement: entry.measurements?.thighs,
  notes: entry.notes,
  photos: entry.photos ?? [],
});

export const progressService = {
  async addEntry(entry: Omit<ProgressEntry, 'id' | 'createdAt' | 'userId'>): Promise<ProgressEntry> {
    try {
      const response = await apiClient.post('/progress/entries', buildProgressPayload(entry));
      return mapApiProgressEntry(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to add progress entry'));
    }
  },

  async getEntries(startDate?: string, endDate?: string): Promise<ProgressEntry[]> {
    try {
      const response = await apiClient.get('/progress/entries', {
        params: { startDate, endDate },
      });
      return Array.isArray(response.data)
        ? response.data.map((entry) => mapApiProgressEntry(entry as Record<string, any>))
        : [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch progress entries'));
    }
  },

  async getStats(startDate?: string, endDate?: string): Promise<ProgressStats> {
    try {
      const response = await apiClient.get<ProgressStats>('/progress/stats', {
        params: { startDate, endDate },
      });
      return {
        ...response.data,
        entries: Array.isArray(response.data.entries)
          ? response.data.entries.map((entry) =>
              mapApiProgressEntry(entry as unknown as Record<string, any>)
            )
          : [],
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch progress stats'));
    }
  },

  async updateEntry(entryId: string, updates: Partial<ProgressEntry>): Promise<ProgressEntry> {
    try {
      const response = await apiClient.put(`/progress/entries/${entryId}`, buildProgressPayload(updates));
      return mapApiProgressEntry(response.data as Record<string, any>);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update progress entry'));
    }
  },

  async deleteEntry(entryId: string): Promise<void> {
    try {
      await apiClient.delete(`/progress/entries/${entryId}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete progress entry'));
    }
  },

  async uploadProgressPhoto(entryId: string, photoUri: string): Promise<string> {
    throw new Error(
      `Progress photo upload is not available on the current backend for entry ${entryId}.`
    );
  },
};
