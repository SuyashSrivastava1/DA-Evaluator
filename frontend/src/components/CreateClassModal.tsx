import React, { useState } from 'react';
import { api, copyToClipboard } from '../api/client.js';
import { PlusCircle, Loader2, Copy, Check, X, BookPlus, ArrowRight } from 'lucide-react';
import { ClassItem } from '../types/index.js';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onClassCreated: () => void;
  onOpenClass?: (classItem: ClassItem) => void;
}

const DEPARTMENTS = [
  'SCOPE (School of Computer Science & Engineering)',
  'SELECT (School of Electrical & Electronics Engineering)',
  'SENSE (School of Electronics & Communication Engineering)',
  'SMEC (School of Mechanical Engineering)',
  'SAS (School of Advanced Sciences)',
  'SSL (School of Social Sciences & Languages)',
  'VSB (VIT School of Business)',
  'VITSOL (VIT School of Law)',
];

export const CreateClassModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onClassCreated,
  onOpenClass,
}) => {
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [customDepartment, setCustomDepartment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdClass, setCreatedClass] = useState<ClassItem | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setSubjectName('');
    setSubjectCode('');
    setDepartment(DEPARTMENTS[0]);
    setCustomDepartment('');
    setError(null);
    setCreatedClass(null);
    setCopied(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalDept = department === 'Other' ? customDepartment.trim() : department;

    if (!subjectName.trim() || !subjectCode.trim() || !finalDept) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.createClass({
        subject_name: subjectName.trim(),
        subject_code: subjectCode.trim().toUpperCase(),
        department: finalDept,
      });

      if (response.success && response.class) {
        setCreatedClass(response.class);
        onClassCreated();
      } else {
        setError(response.message || 'Failed to create class.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create class.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdClass) return;
    const success = await copyToClipboard(createdClass.join_code);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleOpenClassroom = () => {
    if (createdClass && onOpenClass) {
      const target = createdClass;
      handleClose();
      onOpenClass(target);
    } else {
      handleClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {createdClass ? 'Class Created Successfully' : 'Create New Course / Class'}
              </h3>
              <p className="text-xs text-slate-500">
                Faculty Academic Course Registry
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

        {createdClass ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>

            <div>
              <h4 className="text-lg font-bold text-slate-900">
                {createdClass.subject_name}
              </h4>
              <p className="text-xs font-mono text-slate-500 uppercase">
                {createdClass.subject_code} • {createdClass.department}
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded-xl max-w-xs mx-auto">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Student Join Code
              </div>
              <div className="text-2xl font-mono font-bold text-blue-600 tracking-wider">
                {createdClass.join_code}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Share this code with your students to enroll
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:border-blue-400 text-slate-700 hover:text-blue-600 rounded-lg text-xs font-medium transition-colors shadow-sm"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Join Code'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenClassroom}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
              >
                <span>Open Classroom</span>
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
                Subject / Course Title *
              </label>
              <input
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g. Distributed Computing and Microservices"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-slate-900"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Subject Code *
                </label>
                <input
                  type="text"
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CSE3002"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 uppercase text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  School / Dept *
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white text-slate-800"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                  <option value="Other">Other Department...</option>
                </select>
              </div>
            </div>

            {department === 'Other' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Custom Department Name *
                </label>
                <input
                  type="text"
                  value={customDepartment}
                  onChange={(e) => setCustomDepartment(e.target.value)}
                  placeholder="e.g. School of Bio Sciences and Technology"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-slate-900"
                  required
                />
              </div>
            )}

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
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Creating Class...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Create Class & Generate Code</span>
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
