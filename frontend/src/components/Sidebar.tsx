import React from 'react';
import { BookOpen, FileText, Bot, BarChart3, Info } from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';

interface Props {
  onSelectClasses?: () => void;
}

export const Sidebar: React.FC<Props> = ({ onSelectClasses }) => {
  const { user, setSelectedClass } = useAuthStore();

  const handleClassesClick = () => {
    setSelectedClass(null);
    if (onSelectClasses) onSelectClasses();
  };

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-[calc(100vh-4rem)] border-r border-slate-800">
      {/* Semester & Campus Indicator */}
      <div className="p-4 border-b border-slate-800">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Academic Term
        </div>
        <div className="text-sm font-bold text-white mt-0.5">
          Winter Semester 2025-26
        </div>
        <div className="text-xs text-slate-400 mt-1">
          VIT Chennai Campus
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        <button
          type="button"
          onClick={handleClassesClick}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-blue-600 text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer text-left"
        >
          <BookOpen className="w-4 h-4 text-white" />
          <span>My Classes</span>
        </button>

        <div className="pt-2 pb-1 px-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Assessment Pipeline
          </span>
        </div>

        <button
          type="button"
          onClick={() => alert('Assignments & Task Management are fully accessible inside each Class / Course view!')}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <FileText className="w-4 h-4" />
            <span>Assignments</span>
          </div>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
            Sprint 2
          </span>
        </button>

        <button
          type="button"
          onClick={() => alert('AI Rubric definition will unlock in Sprint 3!')}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <Bot className="w-4 h-4" />
            <span>AI Rubrics</span>
          </div>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
            Sprint 3
          </span>
        </button>

        <button
          type="button"
          onClick={() => alert('Gemini 1.5 Pro Context-Cached Evaluator will unlock in Sprint 4!')}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <BarChart3 className="w-4 h-4" />
            <span>Evaluations</span>
          </div>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
            Sprint 4
          </span>
        </button>
      </nav>

      {/* Philosophy & Institutional Info Box */}
      <div className="p-4 m-3 bg-slate-800/70 border border-slate-700/60 rounded-xl text-xs space-y-2">
        <div className="flex items-center gap-1.5 text-blue-400 font-semibold">
          <Info className="w-3.5 h-3.5" />
          <span>Process-First Philosophy</span>
        </div>
        <p className="text-slate-400 leading-relaxed text-[11px]">
          We evaluate the student's authentic AI inquiry, critical feedback, and mistake-correction journey with verbatim evidence extraction.
        </p>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-500 flex items-center justify-between">
        <span>VIT Chennai v1.0 (MVP)</span>
        <span className="font-mono text-[10px] text-slate-400">{user?.role}</span>
      </div>
    </aside>
  );
};
