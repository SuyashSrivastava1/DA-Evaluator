export type UserRole = 'Student' | 'Teacher' | 'Admin';

export interface User {
  user_id: string; // Firebase UID
  email: string;
  full_name: string | null;
  role: UserRole;
  registration_number: string | null;
  created_at: string;
}

export interface ClassItem {
  class_id: string;
  teacher_id: string;
  department: string;
  subject_code: string;
  subject_name: string;
  status: string;
  join_code: string;
  created_at: string;
  teacher_name?: string | null;
  teacher_email?: string;
  enrolled_count?: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface AuthVerifyResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface ClassesResponse {
  success: boolean;
  classes: ClassItem[];
}

export interface CreateClassPayload {
  subject_name: string;
  subject_code: string;
  department: string;
}

export interface JoinClassPayload {
  join_code: string;
}

