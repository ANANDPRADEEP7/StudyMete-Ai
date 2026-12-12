import { BookOpen, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { Outlet } from 'react-router-dom';

const HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: 'Organized Study Materials',
    text: 'Keep all your notes, subjects, and study guides in one focused workspace.',
  },
  {
    icon: Sparkles,
    title: 'AI-Assisted Learning',
    text: 'Turn dense concepts into clear explanations, flashcards, and quizzes.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Student Accounts',
    text: 'Secured by Laravel Sanctum token authentication and isolated student data.',
  },
];

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Branding panel */}
      <aside className="hidden bg-slate-950 p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight">StudyMate AI</p>
            <p className="text-xs text-slate-400">Intelligent Study Companion</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Study smarter, retain faster.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Your personal AI-powered learning workspace built with React and Laravel.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">StudyMate AI • Student Portal</p>
      </aside>

      {/* Form area */}
      <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 lg:col-span-7">
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900">
            StudyMate AI
          </span>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

