import React, { useState } from 'react';
import { api } from '../api/client.js';
import { UserPlus, Loader2, X, CheckCircle, ArrowRight } from 'lucide-react';
import { ClassItem } from '../types/index.js';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onClassJoined: () => void;
  onOpenClass?: (classItem: ClassItem) => void;
}

export const JoinClassModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onClassJoined,
  onOpenClass,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedClass, setJoinedClass] = useState<ClassItem | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setJoinCode('');
    setError(null);
    setJoinedClass(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = joinCode.trim().toUpperCase();
    if (!trimmed) {
      setError('Please provide a valid class join code.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.joinClass({ join_code: trimmed });
      if (response.success && response.class) {
        setJoinedClass(response.class);
        onClassJoined();
      } else {
        setError(response.message || 'Failed to join class.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to join class.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoToClassroom = () => {
    if (joinedClass && onOpenClass) {
      const target = joinedClass;
      handleClose();
      onOpenClass(target);
    } else {
      handleClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Join Course / Class
              </h3>
              <p className="text-xs text-slate-500">
                Enroll in a Teacher's Classroom
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
            {error}
          </div>
        )}

        {joinedClass ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-6 h-6 stroke-[2.5]" />
            </div>

            <div>
              <h4 className="text-lg font-bold text-slate-900">
                Successfully Enrolled!
              </h4>
              <p className="text-sm font-semibold text-blue-600 mt-1">
                {joinedClass.subject_name} ({joinedClass.subject_code})
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {joinedClass.department}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleGoToClassroom}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
              >
                <span>Go to Classroom</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Class Join Code *
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. CSE-98B2"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900"
                required
                autoFocus
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Ask your professor/instructor for the 6 to 8 character course code.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Enrolling...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Join Class</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
