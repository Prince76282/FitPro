import apiClient from './apiClient';
import { getApiErrorMessage } from './apiMappers';

export interface ProgressPhoto {
  id: string;
  imageUrl: string;
  caption?: string;
  date: string;
  createdAt: string;
}

export const progressPhotoService = {
  async upload(imageUrl: string, caption?: string, date?: string): Promise<ProgressPhoto> {
    try {
      const res = await apiClient.post('/progress-photos', { imageUrl, caption, date });
      return res.data as ProgressPhoto;
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to upload photo')); }
  },

  async getAll(): Promise<ProgressPhoto[]> {
    try {
      const res = await apiClient.get('/progress-photos');
      return Array.isArray(res.data) ? res.data as ProgressPhoto[] : [];
    } catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to fetch photos')); }
  },

  async deletePhoto(photoId: string): Promise<void> {
    try { await apiClient.delete(`/progress-photos/${photoId}`); }
    catch (e) { throw new Error(getApiErrorMessage(e, 'Failed to delete photo')); }
  },
};
