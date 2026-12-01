import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore.js';
import { logoutFirebase } from '../config/firebase.js';
import { api } from '../api/client.js';
import {
  LogOut,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Repeat,
  Loader2,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, setUser, setToken, setSelectedClass, logout } = useAuthStore();
  const queryClient = useQueryClient();
  const [switching, setSwitching] = useState(false);

  const handleSignOut = async () => {
    try {
      await logoutFirebase();
    } catch {
      // ignore
    }
    logout();
  };

  const handleDevRoleSwitch = async () => {
    if (!user) return;
    setSwitching(true);

    try {
      const targetRole = user.role === 'Teacher' ? 'Student' : 'Teacher';
      const email =
        targetRole === 'Teacher' ? 'prof.ramesh@vit.ac.in' : 'student.arjun@vitstudent.ac.in';
      const name = targetRole === 'Teacher' ? 'Prof. K. Ramesh (SCOPE)' : 'Arjun Kumar';
      const mockUid = targetRole === 'Teacher' ? 'vit-teacher-dev-01' : 'vit-student-dev-01';
      const devToken = `dev-token:${targetRole}:${mockUid}:${email}:${name}`;

      const response = await api.verifyAuth(devToken);
      if (response.success && response.user) {
        setToken(devToken);
        setUser(response.user);
        setSelectedClass(null);
        queryClient.invalidateQueries({ queryKey: ['classes'] });
      }
    } catch (err: any) {
      console.error('Role switch failed:', err);
    } finally {
      setSwitching(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'Teacher':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <UserCheck className="w-3 h-3" />
            Faculty / Teacher
          </span>
        );
      case 'Admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <ShieldCheck className="w-3 h-3" />
            Administrator
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <GraduationCap className="w-3 h-3" />
            Student
          </span>
        );
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-sm sticky top-0 z-30">
      {/* Brand & VIT Chennai Header */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-vit-blue flex items-center justify-center text-white font-bold text-lg shadow-inner">
            VIT
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 leading-tight">
                AI Academic Assessment Portal
              </h1>
              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium border border-slate-200">
                VIT Chennai
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Institutional AI Process & Exploration Evaluator
            </p>
          </div>
        </div>
      </div>

      {/* User Information & Controls */}
      {user && (
        <div className="flex items-center gap-4">
          {/* Quick Dev Mode Role Switcher */}
          <button
            type="button"
            onClick={handleDevRoleSwitch}
            disabled={switching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors shadow-sm disabled:opacity-50"
            title="Fast switch between Faculty and Student in Dev Mode"
          >
            {switching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Repeat className="w-3.5 h-3.5" />
            )}
            <span>
              Switch to {user.role === 'Teacher' ? 'Student View' : 'Faculty View'}
            </span>
          </button>

          <div className="h-7 w-px bg-slate-200" />

          <div className="flex items-center gap-3 text-right">
            <div>
              <div className="flex items-center justify-end gap-2">
                <span className="text-sm font-semibold text-slate-800">
                  {user.full_name || user.email.split('@')[0]}
                </span>
                {getRoleBadge(user.role)}
              </div>
              <div className="flex items-center justify-end gap-2 text-xs text-slate-500">
                <span>{user.email}</span>
                {user.registration_number && (
                  <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-medium border border-slate-200">
                    Reg: {user.registration_number}
                  </span>
                )}
              </div>
            </div>

            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-sm uppercase">
              {(user.full_name || user.email)[0]}
            </div>
          </div>

          <div className="h-7 w-px bg-slate-200" />

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200"
            title="Sign out of portal"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </header>
  );
};
