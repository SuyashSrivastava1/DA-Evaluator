import { useAuthStore } from '../store/authStore.js';
import {
  AuthVerifyResponse,
  ClassesResponse,
  CreateClassPayload,
  JoinClassPayload,
  User,
  ClassItem,
} from '../types/index.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Only inject state token if caller did not provide an Authorization header
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({
    success: false,
    error: `HTTP ${response.status}: ${response.statusText}`,
  }));

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch {
    return false;
  }
}

export interface EnrolledStudent {
  enrollment_id: string;
  user_id: string;
  email: string;
  full_name: string;
  registration_number: string | null;
  status: string;
}

export interface AssignmentItem {
  assignment_id: string;
  class_id: string;
  title: string;
  description: string | null;
  objectives: string | null;
  deadline: string | null;
  status: string;
  created_at: string;
}

export const api = {
  // 1. Verify token & upsert user in database
  verifyAuth: (tokenOverride?: string): Promise<AuthVerifyResponse> => {
    return request<AuthVerifyResponse>('/auth/verify', {
      method: 'POST',
      headers: tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : {},
    });
  },

  // 2. Register student roll/registration number
  registerNumber: (registration_number: string): Promise<{ success: boolean; message: string; user: User }> => {
    return request<{ success: boolean; message: string; user: User }>('/users/me/register', {
      method: 'PUT',
      body: JSON.stringify({ registration_number }),
    });
  },

  // 3. Get user profile
  getProfile: (): Promise<{ success: boolean; user: User }> => {
    return request<{ success: boolean; user: User }>('/users/me', {
      method: 'GET',
    });
  },

  // 4. Get classes (for Teacher or Student)
  getClasses: (): Promise<ClassesResponse> => {
    return request<ClassesResponse>('/classes', {
      method: 'GET',
    });
  },

  // 5. Get class by ID
  getClassById: (id: string): Promise<{ success: boolean; class: ClassItem }> => {
    return request<{ success: boolean; class: ClassItem }>(`/classes/${id}`, {
      method: 'GET',
    });
  },

  // 6. Get enrolled students in class
  getClassStudents: (id: string): Promise<{ success: boolean; students: EnrolledStudent[] }> => {
    return request<{ success: boolean; students: EnrolledStudent[] }>(`/classes/${id}/students`, {
      method: 'GET',
    });
  },

  // 7. Get assignments in class
  getClassAssignments: (id: string): Promise<{ success: boolean; assignments: AssignmentItem[] }> => {
    return request<{ success: boolean; assignments: AssignmentItem[] }>(`/classes/${id}/assignments`, {
      method: 'GET',
    });
  },

  // 8. Create assignment (Teacher only)
  createAssignment: (
    classId: string,
    payload: { title: string; description?: string; objectives?: string; deadline?: string }
  ): Promise<{ success: boolean; message: string; assignment: AssignmentItem }> => {
    return request<{ success: boolean; message: string; assignment: AssignmentItem }>(
      `/classes/${classId}/assignments`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  // 9. Create new class (Teacher only)
  createClass: (payload: CreateClassPayload): Promise<{ success: boolean; message: string; class: ClassItem }> => {
    return request<{ success: boolean; message: string; class: ClassItem }>('/classes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 10. Join class via code (Student only)
  joinClass: (payload: JoinClassPayload): Promise<{ success: boolean; message: string; class: ClassItem }> => {
    return request<{ success: boolean; message: string; class: ClassItem }>('/classes/join', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
