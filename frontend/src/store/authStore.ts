import { create } from 'zustand';
import { User, ClassItem } from '../types/index.js';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  selectedClass: ClassItem | null;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
  setSelectedClass: (cls: ClassItem | null) => void;
  logout: () => void;
}

const STORAGE_KEY_TOKEN = 'vit_auth_token';
const STORAGE_KEY_USER = 'vit_auth_user';

export const useAuthStore = create<AuthState>((set) => {
  // Initial state from localStorage if available
  const savedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
  const savedUserJson = localStorage.getItem(STORAGE_KEY_USER);
  let savedUser: User | null = null;

  if (savedUserJson) {
    try {
      savedUser = JSON.parse(savedUserJson);
    } catch {
      localStorage.removeItem(STORAGE_KEY_USER);
    }
  }

  return {
    user: savedUser,
    token: savedToken,
    isLoading: false,
    selectedClass: null,
    setUser: (user) => {
      if (user) {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY_USER);
      }
      set({ user });
    },
    setToken: (token) => {
      if (token) {
        localStorage.setItem(STORAGE_KEY_TOKEN, token);
      } else {
        localStorage.removeItem(STORAGE_KEY_TOKEN);
      }
      set({ token });
    },
    setLoading: (isLoading) => set({ isLoading }),
    setSelectedClass: (selectedClass) => set({ selectedClass }),
    logout: () => {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      localStorage.removeItem(STORAGE_KEY_USER);
      set({ user: null, token: null, selectedClass: null });
    },
  };
});
