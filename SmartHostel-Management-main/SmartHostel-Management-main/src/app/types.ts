// src/app/types.ts

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'admin';
  created_at?: string;
}

export interface Payment {
  id: number;
  user_id: number;
  room_type: string;
  amount: string | number;
  upi_ref_id: string;
  screenshot_url: string;
  status: 'pending' | 'completed' | 'rejected';
  created_at: string;
  student_name?: string; // Loaded dynamically in admin list joins
}

export interface RoomInfo {
  roomType: string;
  roomNumber: string;
  monthlyFee: number;
}
