import React, { useState } from 'react';
import { signInWithGoogle } from '../config/firebase.js';
import { api } from '../api/client.js';
import { useAuthStore } from '../store/authStore.js';
import {
  GraduationCap,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layers,
  ArrowRight,
  Code2,
  UserCheck,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { setUser, setToken } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real Google Sign-in flow
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);

    try {
      // 1. Trigger Firebase Google popup
      const { token } = await signInWithGoogle();

      // 2. Verify with backend API
      const response = await api.verifyAuth(token);

      if (response.success && response.user) {
        setToken(token);
        setUser(response.user);
      } else {
        setError(response.message || 'Authentication verification failed.');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      // Helpful message for Firebase config errors
      if (err.code === 'auth/configuration-not-found' || err.message?.includes('api-key')) {
        setError(
          'Firebase client credentials not configured. You can use the Quick Developer Logins below to test immediately!'
        );
      } else {
        setError(err.message || 'Failed to authenticate via Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Quick dev login helper for testing institutional roles directly
  const handleDevLogin = async (role: 'Teacher' | 'Student') => {
    setError(null);
    setLoading(true);

    try {
      const email =
        role === 'Teacher' ? 'prof.ramesh@vit.ac.in' : 'student.arjun@vitstudent.ac.in';
      const name = role === 'Teacher' ? 'Prof. K. Ramesh (SCOPE)' : 'Arjun Kumar';
      const mockUid = role === 'Teacher' ? 'vit-teacher-dev-01' : 'vit-student-dev-01';

      // Format accepted by backend dev token parser: dev-token:<role>:<uid>:<email>:<name>
      const devToken = `dev-token:${role}:${mockUid}:${email}:${name}`;

      const response = await api.verifyAuth(devToken);

      if (response.success && response.user) {
        setToken(devToken);
        setUser(response.user);
      } else {
        setError(response.message || 'Dev verification failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Backend server connection failed. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Top Banner */}
      <header className="border-b border-slate-800 bg-slate-950/60 backdrop-blur px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-blue-500/20">
            VIT
          </div>
          <div>
            <div className="text-sm font-bold text-white tracking-wide">
              Vellore Institute of Technology
            </div>
            <div className="text-xs text-slate-400">
              Chennai Campus • Academic Assessment Division
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-full border border-slate-700/60">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Institutional SSO Verification Portal</span>
        </div>
      </header>

      {/* Main Hero & Auth Container */}
      <main className="max-w-6xl w-full mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center flex-1">
        {/* Left Column: Product Philosophy & Info */}
        <div className="lg:col-span-7 space-y-6 text-white">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Process-First AI Learning Assessment</span>
          </div>

          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Assessing the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300">Natural Learning Journey</span> with AI.
          </h1>

          <p className="text-slate-300 text-base leading-relaxed">
            Unlike traditional platforms that inspect static final submissions, the VIT AI Assessment Portal evaluates your actual conversation dialogue with LLMs. We measure iterative problem solving, critical feedback correction, and conceptual exploration.
          </p>

          {/* Pillars List */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-1.5">
              <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verbatim Evidence</span>
              </div>
              <p className="text-xs text-slate-400 leading-normal">
                Direct quotes from the student's conversation serve as transparent rubric evidence.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-1.5">
              <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
                <Layers className="w-4 h-4" />
                <span>Institutional Grading</span>
              </div>
              <p className="text-xs text-slate-400 leading-normal">
                Faculty define custom weighted rubrics mapped directly to learning outcomes.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Sign In Card */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl p-8 shadow-2xl shadow-blue-950/50 border border-slate-100 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-blue-50 text-blue-700 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <GraduationCap className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Academic Sign-In
              </h2>
              <p className="text-xs text-slate-500">
                Sign in with your official VIT Google Workspace account
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-snug">{error}</span>
              </div>
            )}

            {/* Official Google Sign In Button */}
            <div className="space-y-3">
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-60 group"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Verifying Identity...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Sign in with VIT Google Account</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>

              {/* Institutional Domain Rules */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-[11px] text-slate-600 space-y-1">
                <div className="font-semibold text-slate-800">Domain Guidelines:</div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  <span>Faculty / Instructors: <code className="font-mono text-blue-700">@vit.ac.in</code></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  <span>Students: <code className="font-mono text-emerald-700">@vitstudent.ac.in</code></span>
                </div>
              </div>
            </div>

            {/* Quick Developer Testing Mode */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Code2 className="w-3.5 h-3.5" />
                  Development Quick Login
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono">
                  Bypass Enabled
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDevLogin('Teacher')}
                  disabled={loading}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition-colors"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>As Faculty</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDevLogin('Student')}
                  disabled={loading}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-200 transition-colors"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>As Student</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-4 px-8 text-center text-xs text-slate-500">
        © 2026 Vellore Institute of Technology Chennai. AI Academic Assessment Portal. All Rights Reserved.
      </footer>
    </div>
  );
};
