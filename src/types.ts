export interface Member {
  id: string;
  name: string;
  role: 'chairman' | 'student';
  points: number;
  classRank: 'A' | 'B' | 'C' | 'D';
  pin: string;
  avatar: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  stock: number | 'unlimited';
}

export interface BehaviorRule {
  id: string;
  type: 'credit' | 'penalty';
  behavior: string;
  points: number;
}

export interface Transaction {
  id: string;
  timestamp: string;
  fromId: string; // "system_head", "system_penalty" or memberId
  toId: string; // memberId, "system_head", etc.
  amount: number;
  type: 'earn' | 'spend' | 'transfer' | 'penalty';
  description: string;
  status: 'completed' | 'pending_approval';
  code?: string; // QR checkout reference code
}

export interface SystemState {
  members: Member[];
  rewards: RewardItem[];
  rules: BehaviorRule[];
  transactions: Transaction[];
}
