import { useGymStore } from '../store';

export const useGym = () => {
  const store = useGymStore();

  return {
    gym: store.gym,
    members: store.members,
    trainers: store.trainers,
    fees: store.fees,
    payments: store.payments,
    isLoading: store.isLoading,
    error: store.error,
    setGym: store.setGym,
    fetchMyGym: store.fetchMyGym,
    fetchMembers: store.fetchMembers,
    fetchTrainers: store.fetchTrainers,
    fetchAllPayments: store.fetchAllPayments,
    addMember: store.addMember,
    removeMember: store.removeMember,
    assignTrainer: store.assignTrainer,
    createGym: store.createGym,
    updateGym: store.updateGym,
  };
};
