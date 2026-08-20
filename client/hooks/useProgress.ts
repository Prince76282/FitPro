import { useProgressStore } from '../store';

export const useProgress = () => {
  const store = useProgressStore();

  return {
    entries: store.entries,
    stats: store.stats,
    isLoading: store.isLoading,
    error: store.error,
    addEntry: store.addEntry,
    fetchEntries: store.fetchEntries,
    calculateStats: store.calculateStats,
    deleteEntry: store.deleteEntry,
  };
};
