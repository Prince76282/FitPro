import { useAuthStore } from '../store';

export const useAuth = () => {
  const { user, token, isLoading, error } = useAuthStore();

  const isAuthenticated = !!token && !!user;

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
  };
};
