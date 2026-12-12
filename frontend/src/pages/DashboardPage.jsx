import {
  BookMarked,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock,
  ListTodo,
  Loader2,
  RefreshCw,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  ProductivityChart,
  SubjectProgressChart,
  TaskCompletionChart,
  WeeklyStudyHoursChart,
} from '../components/dashboard/DashboardCharts';
import { RecentActivityCard } from '../components/dashboard/RecentActivityCard';
import { TodaysTimetableCard } from '../components/dashboard/TodaysTimetableCard';
import { UpcomingDeadlinesCard } from '../components/dashboard/UpcomingDeadlinesCard';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import dashboardService from '../services/dashboardService';

export function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const reloadDashboard = useCallback(() => {
    setRefreshing(true);
    setError('');

    return dashboardService
      .getDashboard()
      .then((res) => {
        setDashboard(res.data);
      })
      .catch((err) => {
        setError(err.message || 'Unable to load dashboard statistics.');
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let active = true;

    dashboardService
      .getDashboard()
      .then((res) => {
        if (active) {
          setDashboard(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load dashboard statistics.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-24">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading your study dashboard...</span>
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <p className="text-sm font-semibold text-rose-700">
            Could not load dashboard statistics
          </p>
          <p className="mt-1 text-xs text-slate-500">{error}</p>
          <Button
            className="mt-4"
            size="sm"
            loading={refreshing}
            onClick={reloadDashboard}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const summary = dashboard?.summary ?? {};
  const charts = dashboard?.charts ?? {};
  const upcomingDeadlines = dashboard?.upcoming_deadlines ?? [];
  const todaysTimetable = dashboard?.todays_timetable ?? [];
  const recentActivities = dashboard?.recent_activities ?? [];

  const progressPct = summary.overall_progress_percentage ?? 0;

  return (
    <div className="space-y-6">
      {/* Welcome & overall progress banner */}
      <Card>
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Welcome back, {user?.name || 'Student'}
              </h2>
              {user?.study_goal && (
                <StatusBadge tone="indigo">{user.study_goal}</StatusBadge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Live statistics for week {summary.week_start} to {summary.week_end}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-52">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Overall Progress</span>
                <span className="font-bold text-indigo-600">{progressPct}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                />
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              loading={refreshing}
              onClick={reloadDashboard}
            >
              {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* 8 Statistic KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Subjects"
          value={summary.total_subjects ?? 0}
          helper="Active courses"
          icon={BookMarked}
        />
        <StatCard
          label="Total Study Tasks"
          value={summary.total_tasks ?? 0}
          helper="Across all subjects"
          icon={ListTodo}
        />
        <StatCard
          label="Completed Tasks"
          value={summary.completed_tasks ?? 0}
          helper={`${progressPct}% completion rate`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Pending Tasks"
          value={summary.pending_tasks ?? 0}
          helper="Waiting to start"
          icon={Clock}
        />
        <StatCard
          label="In-Progress Tasks"
          value={summary.in_progress_tasks ?? 0}
          helper="Currently active"
          icon={CheckSquare}
        />
        <StatCard
          label="Weekly Study Hours"
          value={`${summary.weekly_study_hours ?? 0}h`}
          helper={`${summary.weekly_study_minutes ?? 0} mins scheduled`}
          icon={Timer}
        />
        <StatCard
          label="Overall Progress"
          value={`${progressPct}%`}
          helper={`${summary.completed_tasks ?? 0} of ${summary.total_tasks ?? 0} tasks done`}
          icon={TrendingUp}
        />
        <StatCard
          label="Upcoming Deadlines"
          value={summary.upcoming_deadlines_count ?? 0}
          helper={
            summary.overdue_tasks > 0
              ? `${summary.overdue_tasks} overdue`
              : 'No overdue tasks'
          }
          icon={CalendarClock}
        />
      </section>

      {/* 4 Recharts Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WeeklyStudyHoursChart data={charts.weekly_study_hours ?? []} />
        <TaskCompletionChart
          data={charts.task_completion ?? []}
          totalTasks={summary.total_tasks ?? 0}
        />
        <SubjectProgressChart data={charts.subject_progress ?? []} />
        <ProductivityChart data={charts.productivity ?? []} />
      </section>

      {/* Upcoming Deadlines, Today's Timetable & Recent Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <UpcomingDeadlinesCard deadlines={upcomingDeadlines} />
        <TodaysTimetableCard sessions={todaysTimetable} />
        <RecentActivityCard activities={recentActivities} />
      </section>
    </div>
  );
}
