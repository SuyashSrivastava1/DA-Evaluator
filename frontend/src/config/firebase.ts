import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'mock-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'vit-assessment-portal.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'vit-assessment-portal',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'vit-assessment-portal.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1234567890',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1234567890:web:abcdef123456',
};

// Initialize Firebase only if apps are not already registered
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
// Restrict prompt to select Google account
googleProvider.setCustomParameters({
  prompt: 'select_account',
  // VIT institutional hosted domain hint can also be passed if desired:
  // hd: 'vitstudent.ac.in',
});

export async function signInWithGoogle(): Promise<{ token: string; firebaseUser: FirebaseUser }> {
  const result = await signInWithPopup(auth, googleProvider);
  const token = await result.user.getIdToken();
  return {
    token,
    firebaseUser: result.user,
  };
}

export async function logoutFirebase(): Promise<void> {
  await firebaseSignOut(auth);
}

