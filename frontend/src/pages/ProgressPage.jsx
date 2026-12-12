import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  MonthlyProductivityChart,
  SubjectStudyHoursChart,
  WeeklyProductivityChart,
} from '../components/progress/ProgressCharts';
import { StudyHistoryList } from '../components/progress/StudyHistoryList';
import { SubjectProgressCards } from '../components/progress/SubjectProgressCards';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import progressService from '../services/progressService';

export function ProgressPage() {
  const [progress, setProgress] = useState(null);
  const [historySubjectId, setHistorySubjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const reloadProgress = useCallback(
    (subjectFilter = historySubjectId) => {
      setRefreshing(true);
      setError('');

      return progressService
        .getProgress(subjectFilter)
        .then((res) => {
          setProgress(res.data);
        })
        .catch((err) => {
          setError(err.message || 'Unable to load progress statistics.');
        })
        .finally(() => {
          setLoading(false);
          setRefreshing(false);
        });
    },
    [historySubjectId]
  );

  useEffect(() => {
    let active = true;

    progressService
      .getProgress(historySubjectId)
      .then((res) => {
        if (active) {
          setProgress(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load progress statistics.');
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
  }, [historySubjectId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-24">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Calculating academic progress...</span>
        </div>
      </div>
    );
  }

  if (error && !progress) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <p className="text-sm font-semibold text-rose-700">
            Could not load progress statistics
          </p>
          <p className="mt-1 text-xs text-slate-500">{error}</p>
          <Button
            className="mt-4"
            size="sm"
            loading={refreshing}
            onClick={() => reloadProgress()}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const overview = progress?.overview ?? {};
  const monthly = progress?.monthly_summary ?? {};
  const subjectProgress = progress?.subject_progress ?? [];
  const weeklyProductivity = progress?.weekly_productivity ?? [];
  const monthlyProductivity = progress?.monthly_productivity ?? [];
  const studyHistory = progress?.study_history ?? [];

  const completionPct = overview.task_completion_percentage ?? 0;

  return (
    <div className="space-y-6">
      {/* Monthly Study Summary Banner */}
      <Card>
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Academic Progress Overview
              </h2>
              {monthly.month && (
                <StatusBadge tone="indigo">{monthly.month}</StatusBadge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Monthly summary: <strong>{monthly.study_hours ?? 0}h</strong> across{' '}
              <strong>{monthly.sessions_count ?? 0}</strong> study sessions on{' '}
              <strong>{monthly.active_study_days ?? 0}</strong> active days, with{' '}
              <strong>{monthly.completed_tasks ?? 0}</strong> tasks completed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-52">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Task Completion</span>
                <span className="font-bold text-indigo-600">{completionPct}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, completionPct))}%` }}
                />
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              loading={refreshing}
              onClick={() => reloadProgress()}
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

      {/* Top Statistic Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Completed Tasks"
          value={overview.total_completed_tasks ?? 0}
          helper={`Of ${overview.total_tasks ?? 0} total tasks`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Pending Tasks"
          value={overview.pending_tasks ?? 0}
          helper={`${overview.in_progress_tasks ?? 0} in progress`}
          icon={Clock}
        />
        <StatCard
          label="Task Completion"
          value={`${completionPct}%`}
          helper="Overall completion rate"
          icon={TrendingUp}
        />
        <StatCard
          label="Total Study Hours"
          value={`${overview.total_study_hours ?? 0}h`}
          helper={`${overview.total_sessions ?? 0} total sessions`}
          icon={Timer}
        />
        <StatCard
          label="Monthly Study Hours"
          value={`${monthly.study_hours ?? 0}h`}
          helper={`${monthly.active_study_days ?? 0} active days in ${monthly.month || 'month'}`}
          icon={Calendar}
        />
      </section>

      {/* Weekly & Monthly Productivity Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WeeklyProductivityChart data={weeklyProductivity} />
        <MonthlyProductivityChart
          data={monthlyProductivity}
          monthLabel={monthly.month || 'This Month'}
        />
      </section>

      {/* Subject Hours Chart */}
      <SubjectStudyHoursChart data={subjectProgress} />

      {/* Subject Progress Cards */}
      <SubjectProgressCards subjects={subjectProgress} />

      {/* Study History */}
      <StudyHistoryList
        sessions={studyHistory}
        subjects={subjectProgress}
        selectedSubjectId={historySubjectId}
        onSubjectFilterChange={(val) => setHistorySubjectId(val)}
      />
    </div>
  );
}

