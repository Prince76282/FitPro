import { create } from 'zustand';
import { AuthState, LoginPayload, SignupPayload, User } from '../types';
import { authService } from '../services';

export const useAuthStore = create<
  AuthState & {
    login: (payload: LoginPayload) => Promise<void>;
    signup: (payload: SignupPayload) => Promise<void>;
    logout: () => Promise<void>;
    initialize: () => Promise<void>;
    setError: (error: string | null) => void;
    updateUser: (data: Partial<User>) => Promise<void>;
  }
>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  error: null,

  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.login(payload);
      set({ user: res.user, token: res.token, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Login failed', isLoading: false });
      throw error;
    }
  },

  signup: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.signup(payload);
      set({ user: res.user, token: res.token, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Signup failed', isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
      set({ user: null, token: null, error: null, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || 'Logout failed', isLoading: false });
    }
  },

  initialize: async () => {
    set({ isLoading: true });
    try {
      const session = await authService.getStoredSession();
      if (session) {
        set({ user: session.user, token: session.token, error: null, isLoading: false });
      } else {
        set({ user: null, token: null, error: null, isLoading: false });
      }
    } catch (error: any) {
      set({ user: null, token: null, error: error.message || 'Failed to restore session', isLoading: false });
    }
  },

  setError: (error) => set({ error }),

  updateUser: async (data) => {
    try {
      const updatedUser = await authService.updateProfile(data);
      set({ user: updatedUser });
    } catch (error: any) { throw error; }
  },
}));
