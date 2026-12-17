export type BookingStatus = 'Pending' | 'Approved' | 'Completed' | 'Cancelled';

export interface PointHistory {
  id?: string;
  uid?: string;
  d: string;
  t: string;
  p: number;
}

export interface RedemptionRecord {
  id?: string;
  uid?: string;
  userName?: string;
  d: string;
  n: string;
  code: string;
  pts?: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  photo: string;
  points: number;
  earned: number;
  hist: PointHistory[];
  red: RedemptionRecord[];
}

export interface Service {
  id: string;
  name: string;
  desc: string;
  prices: [number, number, number];
  mins: number;
  img: string;
  on: boolean;
}

export interface Reward {
  id: string;
  name: string;
  pts: number;
}

export interface Booking {
  id: string;
  uid: string;
  cust: string;
  phone: string;
  sname: string;
  car: string;
  addons: string[];
  date: string;
  time: string;
  mins: number;
  price: number;
  status: BookingStatus;
  notes: string;
  loc: string;
  photos?: string[];
}

export interface BookedSlot {
  id: string;
  uid: string;
  date: string;
  time: string;
  mins: number;
  status: BookingStatus;
}

export interface OwnerReview {
  id: string;
  car: string;
  pkg: string;
  rating: number;
  title: string;
  comment: string;
  ownerName: string;
  date: string;
  img: string;
  on: boolean;
}

export interface BusinessConfig {
  name: string;
  logo: string;
  contact: string;
  open: string;
  close: string;
  days: string;
  slot: number;
}

export interface Database {
  users: User[];
  services: Service[];
  addons: [string, number][];
  rewards: Reward[];
  bookings: Booking[];
  bookedSlots: BookedSlot[];
  redemptions: RedemptionRecord[];
  reviews: OwnerReview[];
  cfg: BusinessConfig;
}

export interface BookingDraft {
  car?: number;
  sid?: string;
  addons?: number[];
  date?: string;
  time?: string;
  cust?: string;
  phone?: string;
  method?: number;
  loc?: string;
  notes?: string;
  photos?: string[];
}

export type UserTab = 'home' | 'booking' | 'reward' | 'profile';
export type AdminTab = 'overview' | 'bookings' | 'customers' | 'services' | 'reviews' | 'rewards' | 'settings';
