import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore.js';
import { api, copyToClipboard } from '../api/client.js';
import {
  Plus,
  UserPlus,
  Users,
  Copy,
  Check,
  GraduationCap,
  School,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { CreateClassModal } from '../components/CreateClassModal.js';
import { JoinClassModal } from '../components/JoinClassModal.js';
import { RegisterNumberModal } from '../components/RegisterNumberModal.js';
import { ClassDetailsView } from '../components/ClassDetailsView.js';
import { ClassItem } from '../types/index.js';

export const DashboardPage: React.FC = () => {
  const { user, selectedClass, setSelectedClass } = useAuthStore();
  const queryClient = useQueryClient();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Auto-open registration modal if student hasn't registered their registration number
  const isStudentMissingRegNo = user?.role === 'Student' && !user.registration_number;
  const [showRegModal, setShowRegModal] = useState(isStudentMissingRegNo);

  // Fetch classes with React Query
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.getClasses(),
  });

  const classes: ClassItem[] = data?.classes || [];

  const handleCopyCode = async (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const success = await copyToClipboard(code);
    if (success) {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  const filteredClasses = classes.filter(
    (c) =>
      c.subject_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.join_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // If a class is selected, show the Class Details / Classroom View
  if (selectedClass) {
    return (
      <ClassDetailsView
        classItem={selectedClass}
        onBack={() => {
          setSelectedClass(null);
          queryClient.invalidateQueries({ queryKey: ['classes'] });
        }}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-50 min-h-screen">
      {/* Student Missing Reg Number Warning Banner */}
      {isStudentMissingRegNo && (
        <div className="bg-amber-500 text-slate-900 px-6 py-2.5 flex items-center justify-between text-xs font-medium shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-slate-950" />
            <span>
              Your VIT Student Registration Number is missing from your profile. Please register it to link your evaluations.
            </span>
          </div>
          <button
            onClick={() => setShowRegModal(true)}
            className="px-3 py-1 bg-slate-950 text-white rounded text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Register Now
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Welcome & Top Action Bar */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-900">
                {user?.role === 'Teacher' ? 'Faculty Classroom Portal' : 'My Courses'}
              </h2>
              <span className="text-xs bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-semibold">
                {classes.length} {classes.length === 1 ? 'Class' : 'Classes'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {user?.role === 'Teacher'
                ? 'Manage your course sections, share join codes with students, and review AI assessment rubrics.'
                : 'Access your enrolled classes, submit conversational learning exports, and receive process-based evaluation.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-white rounded-lg border border-slate-200 transition-colors"
              title="Refresh classes"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>

            {user?.role === 'Teacher' || user?.role === 'Admin' ? (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all shadow-blue-500/10 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Class</span>
              </button>
            ) : (
              <button
                onClick={() => setIsJoinModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all shadow-emerald-500/10 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Join Class with Code</span>
              </button>
            )}
          </div>
        </div>

        {/* Search and Filter Strip */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by course code, title, or department..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-800">{filteredClasses.length}</span> courses
          </div>
        </div>

        {/* Error State */}
        {isError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>Failed to fetch classes: {(error as any)?.message || 'Database connection error'}</span>
            </div>
            <button
              onClick={() => refetch()}
              className="px-3 py-1 bg-red-600 text-white font-medium rounded hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm animate-pulse space-y-4"
              >
                <div className="flex justify-between items-start">
                  <div className="h-5 w-20 bg-slate-200 rounded" />
                  <div className="h-5 w-16 bg-slate-200 rounded-full" />
                </div>
                <div className="h-6 w-3/4 bg-slate-200 rounded" />
                <div className="h-4 w-1/2 bg-slate-100 rounded" />
                <div className="pt-4 border-t border-slate-100 flex justify-between">
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-4 w-16 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredClasses.length === 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto shadow-sm space-y-4">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto">
              <School className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                {user?.role === 'Teacher' ? 'No Classes Created Yet' : 'No Enrolled Classes Found'}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                {user?.role === 'Teacher'
                  ? 'Get started by creating your first course section to distribute join codes to your students.'
                  : 'You have not joined any classes yet. Click "Join Class with Code" and input the join code provided by your instructor.'}
              </p>
            </div>
            <div className="pt-2">
              {user?.role === 'Teacher' || user?.role === 'Admin' ? (
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Your First Class</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsJoinModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Enter Class Join Code</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Classes Cards Grid */}
        {!isLoading && filteredClasses.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClasses.map((c) => (
              <div
                key={c.class_id}
                onClick={() => setSelectedClass(c)}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-400 hover:shadow-lg p-6 shadow-sm transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  {/* Top Bar: Subject Code & Status */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-1 rounded-md tracking-wider">
                      {c.subject_code}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {c.status}
                    </span>
                  </div>

                  {/* Subject Name */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {c.subject_name}
                  </h3>

                  {/* Department */}
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                    {c.department}
                  </p>

                  {/* Teacher Info (for students) */}
                  {user?.role === 'Student' && c.teacher_name && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                      <div>
                        <span className="font-semibold text-slate-800">{c.teacher_name}</span>
                        {c.teacher_email && (
                          <span className="text-slate-400 block text-[11px]">{c.teacher_email}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Teacher View: Join Code Box */}
                  {user?.role === 'Teacher' && (
                    <div className="mt-4 p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Class Join Code
                        </div>
                        <div className="font-mono text-sm font-bold text-blue-700">
                          {c.join_code}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(c.join_code, e)}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-white rounded-md border border-slate-200 transition-colors"
                        title="Copy join code for students"
                      >
                        {copiedCode === c.join_code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700 text-[11px]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span className="text-[11px]">Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom Footer Info */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {c.enrolled_count !== undefined
                        ? `${c.enrolled_count} ${c.enrolled_count === 1 ? 'Student' : 'Students'}`
                        : 'Enrolled'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedClass(c);
                    }}
                    className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:text-blue-800 transition-colors cursor-pointer group-hover:translate-x-0.5"
                  >
                    <span>{user?.role === 'Teacher' ? 'Manage Classroom' : 'Open Course'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateClassModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onClassCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['classes'] });
        }}
        onOpenClass={(newClass) => {
          setSelectedClass(newClass);
        }}
      />

      <JoinClassModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onClassJoined={() => {
          queryClient.invalidateQueries({ queryKey: ['classes'] });
        }}
        onOpenClass={(joined) => {
          setSelectedClass(joined);
        }}
      />

      <RegisterNumberModal
        isOpen={showRegModal}
        onSuccess={() => setShowRegModal(false)}
      />
    </div>
  );
};
