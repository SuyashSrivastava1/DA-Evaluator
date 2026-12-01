import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, copyToClipboard, EnrolledStudent, AssignmentItem } from '../api/client.js';
import { useAuthStore } from '../store/authStore.js';
import {
  ArrowLeft,
  Users,
  FileText,
  Sparkles,
  Copy,
  Check,
  Plus,
  Calendar,
  Loader2,
  CheckCircle2,
  X,
} from 'lucide-react';
import { ClassItem } from '../types/index.js';

interface Props {
  classItem: ClassItem;
  onBack: () => void;
}

export const ClassDetailsView: React.FC<Props> = ({ classItem, onBack }) => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'assignments' | 'students' | 'rubric'>('assignments');
  const [copied, setCopied] = useState(false);
  const [isCreateAssignmentOpen, setIsCreateAssignmentOpen] = useState(false);

  // Assignment form state
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignObj, setAssignObj] = useState('');
  const [assignDeadline, setAssignDeadline] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Queries
  const { data: studentsData, isLoading: loadingStudents } = useQuery({
    queryKey: ['classStudents', classItem.class_id],
    queryFn: () => api.getClassStudents(classItem.class_id),
    enabled: activeTab === 'students',
  });

  const { data: assignmentsData, isLoading: loadingAssignments } = useQuery({
    queryKey: ['classAssignments', classItem.class_id],
    queryFn: () => api.getClassAssignments(classItem.class_id),
  });

  const students: EnrolledStudent[] = studentsData?.students || [];
  const assignments: AssignmentItem[] = assignmentsData?.assignments || [];

  const handleCopyCode = async () => {
    const success = await copyToClipboard(classItem.join_code);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);

    if (!assignTitle.trim()) {
      setAssignError('Title is required.');
      return;
    }

    setAssignLoading(true);
    try {
      await api.createAssignment(classItem.class_id, {
        title: assignTitle.trim(),
        description: assignDesc.trim() || undefined,
        objectives: assignObj.trim() || undefined,
        deadline: assignDeadline || undefined,
      });

      queryClient.invalidateQueries({ queryKey: ['classAssignments', classItem.class_id] });
      setIsCreateAssignmentOpen(false);
      setAssignTitle('');
      setAssignDesc('');
      setAssignObj('');
      setAssignDeadline('');
    } catch (err: any) {
      setAssignError(err.message || 'Failed to create assignment.');
    } finally {
      setAssignLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 min-h-screen">
      {/* Top Banner Navigation */}
      <div className="bg-white border-b border-slate-200 px-8 py-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Classes</span>
        </button>

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded">
                {classItem.subject_code}
              </span>
              <h2 className="text-2xl font-bold text-slate-900">
                {classItem.subject_name}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {classItem.department} • Status:{' '}
              <span className="font-semibold text-emerald-600">{classItem.status}</span>
            </p>
          </div>

          {/* Join Code Card (For Teacher) */}
          {user?.role === 'Teacher' && (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl px-4 py-2 flex items-center gap-4">
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Course Join Code
                </div>
                <div className="font-mono text-base font-bold text-blue-600">
                  {classItem.join_code}
                </div>
              </div>
              <button
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-blue-400 text-slate-700 hover:text-blue-600 rounded-lg text-xs font-medium transition-all shadow-sm"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}

          {/* Teacher Info Card (For Student) */}
          {user?.role === 'Student' && classItem.teacher_name && (
            <div className="text-right">
              <div className="text-[11px] text-slate-400 font-medium">Instructor</div>
              <div className="text-sm font-bold text-slate-800">{classItem.teacher_name}</div>
              <div className="text-xs text-slate-500">{classItem.teacher_email}</div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-8 mt-6 border-b border-slate-100 -mb-4">
          <button
            onClick={() => setActiveTab('assignments')}
            className={`pb-3 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 ${
              activeTab === 'assignments'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Assignments ({assignments.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('students')}
            className={`pb-3 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 ${
              activeTab === 'students'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Enrolled Students</span>
          </button>

          <button
            onClick={() => setActiveTab('rubric')}
            className={`pb-3 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 ${
              activeTab === 'rubric'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Evaluation Philosophy</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="p-8 max-w-6xl w-full mx-auto">
        {/* Tab 1: Assignments */}
        {activeTab === 'assignments' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Course Coursework & Prompts</h3>
                <p className="text-xs text-slate-500">
                  Tasks designed to assess conceptual inquiry with LLMs.
                </p>
              </div>

              {user?.role === 'Teacher' && (
                <button
                  onClick={() => setIsCreateAssignmentOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Assignment</span>
                </button>
              )}
            </div>

            {loadingAssignments ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : assignments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">No Assignments Created Yet</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {user?.role === 'Teacher'
                    ? 'Create your first assignment. Students will submit their AI conversation exports from ChatGPT or Claude for process grading.'
                    : 'Your instructor has not posted any assignments for this course yet.'}
                </p>
                {user?.role === 'Teacher' && (
                  <button
                    onClick={() => setIsCreateAssignmentOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Assignment</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignments.map((a) => (
                  <div
                    key={a.assignment_id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <h4 className="text-base font-bold text-slate-900">{a.title}</h4>
                      <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded">
                        {a.status}
                      </span>
                    </div>

                    {a.description && (
                      <p className="text-xs text-slate-600 line-clamp-3">{a.description}</p>
                    )}

                    {a.objectives && (
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                        <span className="font-semibold text-slate-700 block">Learning Objectives:</span>
                        <p className="text-slate-600 text-[11px] leading-relaxed">{a.objectives}</p>
                      </div>
                    )}

                    {a.deadline && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Deadline: {new Date(a.deadline).toLocaleDateString()}</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        Conversation Evaluator Ready
                      </span>
                      <button
                        onClick={() => alert('Conversational import & AI evaluation will unlock in Sprint 2/3!')}
                        className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold transition-colors"
                      >
                        {user?.role === 'Teacher' ? 'View Submissions' : 'Submit AI Chat'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Enrolled Students */}
        {activeTab === 'students' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Enrolled Student Roster</h3>
              <p className="text-xs text-slate-500">
                Official students enrolled via course join code <code className="font-mono font-bold text-blue-600">{classItem.join_code}</code>
              </p>
            </div>

            {loadingStudents ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : students.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">No Students Enrolled Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Share the join code <strong className="font-mono text-blue-600">{classItem.join_code}</strong> with your students to have them appear in this roster.
                </p>
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied Join Code' : 'Copy Join Code'}</span>
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Student Name</th>
                      <th className="px-6 py-3">Registration Number</th>
                      <th className="px-6 py-3">Institutional Email</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((s) => (
                      <tr key={s.enrollment_id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs uppercase">
                            {s.full_name[0] || 'S'}
                          </div>
                          <span>{s.full_name}</span>
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-blue-700">
                          {s.registration_number || (
                            <span className="text-slate-400 font-normal italic">Pending</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-600">{s.email}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: AI Rubric Philosophy */}
        {activeTab === 'rubric' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Process-Driven AI Evaluation Model
                </h3>
                <p className="text-xs text-slate-500">
                  Gemini 1.5 Pro Context-Cached Conversational Assessment Engine
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Traditional evaluations inspect only final source code or essays, encouraging students to hide their AI usage. At VIT Chennai, we flip this paradigm: students submit the full conversation transcript from ChatGPT or Claude.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-bold text-blue-600">1. Conceptual Exploration</div>
                <p className="text-[11px] text-slate-500">
                  Did the student ask probing, foundational questions rather than demanding copy-paste answers?
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-bold text-indigo-600">2. Critical Verification</div>
                <p className="text-[11px] text-slate-500">
                  Did the student challenge hallucinated or sub-optimal AI suggestions with domain rationale?
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-bold text-emerald-600">3. Verbatim Evidence</div>
                <p className="text-[11px] text-slate-500">
                  Every rubric score is backed by direct quotes extracted from the student's conversation.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Create Assignment */}
      {isCreateAssignmentOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Create Course Assignment</h3>
              </div>
              <button
                onClick={() => setIsCreateAssignmentOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {assignError && (
              <div className="mt-3 p-2.5 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
                {assignError}
              </div>
            )}

            <form onSubmit={handleCreateAssignment} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Assignment Title *
                </label>
                <input
                  type="text"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="e.g. Distributed Consensus & Raft Protocol Inquiry"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  value={assignDesc}
                  onChange={(e) => setAssignDesc(e.target.value)}
                  placeholder="Describe the task and how students should converse with the AI..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Key Learning Objectives
                </label>
                <input
                  type="text"
                  value={assignObj}
                  onChange={(e) => setAssignObj(e.target.value)}
                  placeholder="e.g. Leader election, log replication edge-cases, network partitions"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateAssignmentOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignLoading}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-60"
                >
                  {assignLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>Publish Assignment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
