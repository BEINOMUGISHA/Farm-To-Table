
export type Role = 'guest' | 'farmer' | 'hub_manager' | 'buyer';

export enum QCStatus {
  PENDING = 'PENDING',
  PASSED = 'PASSED',
  REJECTED = 'REJECTED',
  DISPUTED = 'DISPUTED'
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'order' | 'product' | 'offer' | 'info';
  read: boolean;
  timestamp: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  farmer: string;
  price: number;
  quantity: number;
  unit: string;
  imageUrl: string;
  qcStatus: QCStatus;
  harvestDate: string;
  reviews?: Review[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface TrainingModule {
  id: string;
  title: string;
  description: string;
  duration: string;
  completed: boolean;
}

export interface QCReport {
  id: string;
  productId: string;
  stage: 1 | 2 | 3;
  timestamp: string;
  inspector: string;
  notes: string;
  imageUrl?: string;
  aiAnalysis?: string;
  score?: number; // 1-10
}

export interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  phone: string;
  isDefault: boolean;
}

export interface ActivityLog {
  id: string;
  action: 'viewed' | 'searched' | 'ordered' | 'login' | 'verified';
  details: string;
  timestamp: string;
  link?: string; // ID or query to link back to
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  addresses: Address[];
  recentActivity: ActivityLog[];
  isPremium: boolean;
  isVerified: boolean;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
}

export type PaymentMethod = 'mobile_money' | 'card' | 'paypal' | 'wallet_pay' | 'bank_transfer' | 'crypto' | 'qr_pay';

export interface Order {
  id: string;
  date: string;
  items: string;
  total: number;
  status: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  paymentMethod: PaymentMethod;
}
