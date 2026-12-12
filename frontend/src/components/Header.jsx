import { LogOut, Menu, RefreshCw, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApiHealth } from '../hooks/useApiHealth';
import { useApp } from '../hooks/useApp';
import { useAuth } from '../hooks/useAuth';
import { NotificationBell } from './notifications/NotificationBell';
import { Button } from './ui/Button';
import { StatusBadge } from './ui/StatusBadge';

const PAGE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Overview of your StudyMate AI workspace and live backend status.',
  },
  '/subjects': {
    title: 'Subjects',
    subtitle: 'Create, search, and manage your courses and subject-wise tasks.',
  },
  '/tasks': {
    title: 'Study Tasks',
    subtitle: 'Track assignments, priorities, deadlines, and completion status.',
  },
  '/timetable': {
    title: 'Study Timetable',
    subtitle: 'Weekly Monday–Sunday schedule and today’s study sessions.',
  },
  '/ai-planner': {
    title: 'AI Study Plan Generator',
    subtitle: 'Generate personalized daily study schedules, revision plans, and exam prep.',
  },
  '/ai-assistant': {
    title: 'AI Study Assistant',
    subtitle: 'Ask study questions, explain programming concepts, and practice problems.',
  },
  '/ai-recommendations': {
    title: 'Smart Study Recommendations',
    subtitle: 'AI analysis of incomplete tasks, subjects needing attention, and study slots.',
  },
  '/ai-quiz': {
    title: 'AI Quiz Generator',
    subtitle: 'Topic-based multiple-choice quizzes with explanations and score tracking.',
  },
  '/ai-summarizer': {
    title: 'AI Notes Summarizer',
    subtitle: 'Extract concise summaries, key points, and review questions from your notes.',
  },
  '/progress': {
    title: 'Academic Progress Tracking',
    subtitle: 'Weekly and monthly productivity, subject completion, and study history.',
  },
  '/notifications': {
    title: 'Notification Center',
    subtitle: 'Task deadlines, overdue alerts, study sessions, and exam reminders.',
  },
  '/workspace': {
    title: 'Study Workspace',
    subtitle: 'Manage subjects, uploaded study materials, and notes.',
  },
  '/tutor': {
    title: 'AI Tutor',
    subtitle: 'Interactive AI-assisted explanations and study Q&A.',
  },
  '/practice': {
    title: 'Flashcards & Quizzes',
    subtitle: 'Active recall decks and adaptive practice sessions.',
  },
  '/analytics': {
    title: 'Analytics',
    subtitle: 'Study progress and performance insights.',
  },
  '/system': {
    title: 'System Status',
    subtitle: 'Live Laravel API, MySQL database, and response latency diagnostics.',
  },
  '/profile': {
    title: 'Student Profile',
    subtitle: 'Manage your account details, study focus, and password.',
  },
};

export function Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { toggleMobileSidebar } = useApp();
  const { user, logout } = useAuth();
  const { isConnected, loading, latencyMs, error, refreshHealth } = useApiHealth();
  const [loggingOut, setLoggingOut] = useState(false);

  const meta =
    PAGE_META[pathname] ??
    (pathname.startsWith('/subjects/')
      ? {
          title: 'Subject Details',
          subtitle: 'Inspect subject metadata and subject-wise tasks.',
        }
      : {
          title: 'StudyMate AI',
          subtitle: 'AI-powered study companion',
        });

  let statusBadge = (
    <StatusBadge tone="neutral" dot>
      Checking API...
    </StatusBadge>
  );

  if (!loading && isConnected) {
    statusBadge = (
      <StatusBadge tone="success" dot>
        API{latencyMs !== null ? ` ${latencyMs}ms` : ' Online'}
      </StatusBadge>
    );
  } else if (!loading && error) {
    statusBadge = (
      <StatusBadge tone="error" dot>
        API Offline
      </StatusBadge>
    );
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={toggleMobileSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden sm:block">{statusBadge}</div>

        <Button
          variant="ghost"
          size="sm"
          loading={loading}
          onClick={refreshHealth}
          aria-label="Refresh API status"
          title="Check API health"
        >
          {!loading && <RefreshCw className="h-3.5 w-3.5" />}
        </Button>

        <NotificationBell />

        {user && (
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <User className="h-3.5 w-3.5 text-indigo-600" />
            <span className="hidden max-w-28 truncate md:inline">{user.name}</span>
          </Link>
        )}

        <Button
          variant="secondary"
          size="sm"
          loading={loggingOut}
          onClick={handleLogout}
          aria-label="Sign out"
        >
          {!loggingOut && <LogOut className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
