import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore.js';
import { api } from '../api/client.js';
import { ShieldAlert, CheckCircle2, Loader2, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onSuccess: () => void;
  onClose?: () => void;
}

export const RegisterNumberModal: React.FC<Props> = ({ isOpen, onSuccess, onClose }) => {
  const { user, setUser } = useAuthStore();
  const [regNumber, setRegNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = regNumber.trim().toUpperCase();
    if (!trimmed) {
      setError('Please provide your registration number.');
      return;
    }

    if (trimmed.length < 5) {
      setError('Registration number must be at least 5 characters (e.g. 25BCE536).');
      return;
    }

    setLoading(true);
    try {
      const response = await api.registerNumber(trimmed);
      if (response.success && response.user) {
        setUser(response.user);
        onSuccess();
      } else {
        setError(response.message || 'Failed to update registration number.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while updating registration number.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    if (onClose) {
      onClose();
    } else {
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-150 relative">
        <button
          type="button"
          onClick={handleSkip}
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          title="Dismiss"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              VIT Registration Required
            </h3>
            <p className="text-xs text-slate-500">
              Institutional Profile Completion
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-5 leading-relaxed">
          Welcome to the VIT AI Academic Assessment Portal,{' '}
          <strong className="text-slate-900">{user?.full_name || user?.email}</strong>.
          To link your conversational assessments with official COE records, please input your VIT Student Registration Number.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-start gap-2">
            <span className="font-semibold">Error:</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Registration Number
            </label>
            <div className="relative">
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                placeholder="e.g. 25BCE536 or 22BCI0123"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-mono tracking-wider uppercase text-slate-900"
                maxLength={20}
                autoFocus
                required
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Format: 2-digit admission year + 3-letter branch + roll number.
            </p>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={handleSkip}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-xs shadow-sm transition-all disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Save</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
