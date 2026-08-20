export interface GymInfo {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  location?: string;
  feeAmount?: number;
  feeCurrency: string;
  feeBillingCycle: string;
  feeDueDay?: number;
  logo?: string;
  description?: string;
  equipment: string[];
  upiId?: string;
  ownerId: string;
  createdAt: string;
}

export interface Gym {
  id: string;
  name: string;
  location: string;
  address: string;
  phone: string;
  email: string;
  ownerId: string;
  logo?: string;
  createdAt: string;
}

export interface Member {
  id: string;
  userId: string;
  gymId: string;
  joinDate: string;
  membershipStatus: 'active' | 'inactive' | 'suspended';
  membershipType: 'basic' | 'premium' | 'vip';
  feesPaid: boolean;
  nextDueDate?: string;
  assignedTrainer?: string;
  name?: string;
  email?: string;
  phone?: string;
}

export interface Trainer {
  id: string;
  userId: string;
  gymId: string;
  specialization?: string[];
  assignedMembers: string[];
  joinDate: string;
  isActive: boolean;
  name?: string;
  email?: string;
  phone?: string;
}

export interface GymFee {
  id: string;
  gymId: string;
  membershipType: 'basic' | 'premium' | 'vip';
  amount: number;
  currency: string;
  billingCycle: 'monthly' | 'quarterly' | 'yearly';
  lastUpdated: string;
}

export interface MemberPayment {
  id: string;
  memberId: string;
  gymId?: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'cash' | 'card' | 'transfer';
  status: 'pending' | 'completed' | 'failed';
  dueDate: string;
  notes?: string;
  memberName?: string;
}

export interface UserSearchResult {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface GymStore {
  gym: GymInfo | null;
  members: Member[];
  trainers: Trainer[];
  fees: GymFee[];
  payments: MemberPayment[];
  isLoading: boolean;
  error: string | null;
  setGym: (gym: GymInfo) => void;
  fetchMyGym: () => Promise<void>;
  fetchMembers: (gymId?: string) => Promise<void>;
  fetchTrainers: (gymId?: string) => Promise<void>;
  fetchAllPayments: () => Promise<void>;
  addMember: (gymId: string, userId: string) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  addTrainer: (gymId: string, userId: string) => Promise<void>;
  removeTrainer: (gymId: string, trainerId: string) => Promise<void>;
  assignTrainer: (gymId: string, trainerId: string, memberId: string) => Promise<void>;
  createGym: (data: Partial<GymInfo>) => Promise<GymInfo>;
  updateGym: (gymId: string, data: Partial<GymInfo>) => Promise<GymInfo>;
}
