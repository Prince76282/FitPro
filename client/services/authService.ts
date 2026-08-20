import apiClient from './apiClient';
import { User, LoginPayload, SignupPayload, AuthResponse } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AUTH_ENDPOINTS } from '../constants';
import { getApiErrorMessage, mapApiUser } from './apiMappers';

type BackendAuthResponse = {
  user: Record<string, any>;
  accessToken: string;
  refreshToken?: string;
};

const persistSession = async (response: BackendAuthResponse): Promise<AuthResponse> => {
  const mappedUser = mapApiUser(response.user);
  await AsyncStorage.setItem('authToken', response.accessToken);
  await AsyncStorage.setItem('user', JSON.stringify(mappedUser));
  if (response.refreshToken) await AsyncStorage.setItem('refreshToken', response.refreshToken);
  return { user: mappedUser, token: response.accessToken, refreshToken: response.refreshToken };
};

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    try {
      const res = await apiClient.post<BackendAuthResponse>(AUTH_ENDPOINTS.LOGIN, payload);
      return persistSession(res.data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Login failed'));
    }
  },

  async signup(payload: SignupPayload): Promise<AuthResponse> {
    try {
      const res = await apiClient.post<BackendAuthResponse>(AUTH_ENDPOINTS.SIGNUP, {
        ...payload,
        role: payload.role.toUpperCase(),
      });
      return persistSession(res.data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Signup failed'));
    }
  },

  async logout(): Promise<void> {
    const refreshToken = await AsyncStorage.getItem('refreshToken');
    try {
      if (refreshToken) await apiClient.post(AUTH_ENDPOINTS.LOGOUT, { refreshToken });
    } catch { /* clear local even if backend fails */ }
    await AsyncStorage.multiRemove(['authToken', 'refreshToken', 'user']);
  },

  async getStoredSession(): Promise<AuthResponse | null> {
    const [token, refreshToken, userStr] = await AsyncStorage.multiGet([
      'authToken', 'refreshToken', 'user',
    ]).then((items) => items.map(([, v]) => v));

    if (!token || !userStr) return null;
    return {
      token,
      refreshToken: refreshToken ?? undefined,
      user: mapApiUser(JSON.parse(userStr) as User),
    };
  },

  async getCurrentUser(): Promise<User | null> {
    return (await this.getStoredSession())?.user ?? null;
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    try {
      const res = await apiClient.post<{ message: string }>(AUTH_ENDPOINTS.FORGOT_PASSWORD, { email });
      return res.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to send reset instructions'));
    }
  },

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    try {
      const res = await apiClient.post<{ message: string }>(AUTH_ENDPOINTS.RESET_PASSWORD, { token, password });
      return res.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to reset password'));
    }
  },

  async updateProfile(data: Partial<User>): Promise<User> {
    try {
      const res = await apiClient.put<Record<string, any>>('/auth/profile', data);
      const updatedUser = mapApiUser(res.data);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      return updatedUser;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update profile'));
    }
  },
};
