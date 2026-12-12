import {
  AlertTriangle,
  BookMarked,
  CalendarPlus,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { SessionFormModal } from '../components/timetable/SessionFormModal';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import aiService from '../services/aiService';
import subjectService from '../services/subjectService';
import timetableService from '../services/timetableService';

const URGENCY_TONES = {
  High: 'error',
  Medium: 'warning',
  Low: 'neutral',
};

export function AiRecommendationsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [snapshot, setSnapshot] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [activeRec, setActiveRec] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [scheduledToast, setScheduledToast] = useState('');

  const [sessionModal, setSessionModal] = useState({
    open: false,
    initialSession: null,
  });

  useEffect(() => {
    let active = true;

    Promise.all([aiService.getRecommendations(), subjectService.getSubjects()])
      .then(([recRes, subjRes]) => {
        if (!active) return;
        const list = Array.isArray(recRes.data) ? recRes.data : [];
        setRecommendations(list);
        setSnapshot(recRes.meta?.snapshot ?? null);
        if (list.length > 0) setActiveRec(list[0]);
        setSubjects(Array.isArray(subjRes.data) ? subjRes.data : []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load study recommendations.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setScheduledToast('');
    try {
      const res = await aiService.generateRecommendations();
      const created = res.data;
      setRecommendations((prev) => [created, ...prev]);
      setActiveRec(created);
    } catch (err) {
      setError(err.message || 'Unable to generate recommendations.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await aiService.deleteRecommendation(id);
      setRecommendations((prev) => {
        const remaining = prev.filter((r) => r.id !== id);
        if (activeRec?.id === id) {
          setActiveRec(remaining[0] ?? null);
        }
        return remaining;
      });
    } catch (err) {
      setError(err.message || 'Failed to delete recommendation.');
    }
  };

  const openScheduleModal = (recSession) => {
    const matchedSubject = subjects.find(
      (s) =>
        s.id === recSession.subject_id ||
        s.subject_code === recSession.subject_code
    );

    setSessionModal({
      open: true,
      initialSession: {
        subject_id: matchedSubject?.id || subjects[0]?.id || '',
        study_date: recSession.recommended_date,
        start_time: recSession.start_time || '09:00',
        end_time: recSession.end_time || '10:00',
        topic: recSession.topic || '',
        notes: recSession.rationale || '',
      },
    });
  };

  const handleScheduleConfirm = async (payload) => {
    await timetableService.createSession(payload);
    setScheduledToast(`Scheduled "${payload.topic}" on ${payload.study_date} in your timetable.`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm text-slate-500">Analyzing your study workload...</span>
      </div>
    );
  }

  const data = activeRec?.recommendations_data ?? {};
  const attentionSubjects = Array.isArray(data.subjects_needing_attention)
    ? data.subjects_needing_attention
    : [];
  const priorityTasks = Array.isArray(data.priority_tasks) ? data.priority_tasks : [];
  const recommendedSessions = Array.isArray(data.recommended_sessions)
    ? data.recommended_sessions
    : [];
  const strategyTips = Array.isArray(data.study_strategy_tips)
    ? data.study_strategy_tips
    : [];

  return (
    <div className="space-y-6">
      {/* Live Snapshot KPIs + Generate Button */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Your Subjects"
          value={snapshot?.total_subjects ?? 0}
          icon={BookMarked}
        />
        <StatCard
          label="Incomplete Tasks"
          value={snapshot?.incomplete_tasks_count ?? 0}
          icon={AlertTriangle}
        />
        <StatCard
          label="Overdue Tasks"
          value={snapshot?.overdue_tasks_count ?? 0}
          icon={AlertTriangle}
        />
        <StatCard
          label="7-Day Sessions"
          value={snapshot?.recent_7_day_sessions_count ?? 0}
          icon={CalendarPlus}
        />
      </section>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              AI Workload & Priority Analyzer
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Scans your incomplete tasks, overdue deadlines, and recent study hours to
              recommend subjects needing attention and optimal study blocks.
            </p>
          </div>
          <Button loading={generating} onClick={handleGenerate}>
            {!generating && <Sparkles className="h-4 w-4" />}
            {generating ? 'Analyzing Workload...' : 'Generate Smart Recommendations'}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {scheduledToast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{scheduledToast}</span>
        </div>
      )}

      {!activeRec ? (
        <EmptyState
          icon={Sparkles}
          title="No smart recommendations generated yet"
          description="Click 'Generate Smart Recommendations' above to let StudyMate AI analyze your tasks and schedule."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <Card className="border-indigo-200">
              <CardHeader
                title="AI Assessment Summary"
                description={`Generated ${new Date(activeRec.created_at).toLocaleString()}`}
              />
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-slate-700">{activeRec.summary}</p>
                {strategyTips.length > 0 && (
                  <div className="space-y-1.5 rounded-xl bg-amber-50/70 border border-amber-200/70 p-4">
                    {strategyTips.map((tip, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-amber-950">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Subjects Needing Attention */}
            <Card>
              <CardHeader
                title="Subjects Needing Attention"
                description="Ranked by incomplete backlog, due dates, and study balance."
              />
              <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {attentionSubjects.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-600">
                        {item.subject_code} • {item.subject_name}
                      </span>
                      <StatusBadge tone={URGENCY_TONES[item.urgency] ?? 'warning'}>
                        {item.urgency}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-slate-600">{item.reason}</p>
                    <p className="text-xs font-medium text-slate-900">
                      Action: {item.recommended_action}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recommended Study Sessions */}
            <Card>
              <CardHeader
                title="Recommended Study Sessions"
                description="Click 'Schedule in Timetable' to save any recommended block directly."
              />
              <CardContent className="space-y-3">
                {recommendedSessions.map((session, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <StatusBadge tone="indigo">{session.subject_code}</StatusBadge>
                        <span className="font-medium text-slate-700">
                          {session.recommended_date} • {session.start_time} – {session.end_time}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{session.topic}</p>
                      <p className="text-xs text-slate-500">{session.rationale}</p>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openScheduleModal(session)}
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Schedule in Timetable
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right sidebar: Priority Tasks + History */}
          <div className="space-y-6 xl:col-span-4">
            <Card>
              <CardHeader title="Priority Tasks to Tackle" />
              <CardContent className="space-y-2.5">
                {priorityTasks.length === 0 ? (
                  <p className="text-xs text-slate-500">No priority tasks flagged.</p>
                ) : (
                  priorityTasks.map((t, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-indigo-600">{t.subject_code}</span>
                        {t.due_date && (
                          <span className="text-slate-400">Due {t.due_date}</span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{t.task_title}</p>
                      <p className="text-[11px] text-slate-500">{t.reason}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Previous Analyses" />
              <CardContent className="space-y-2">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className={`flex items-start justify-between gap-2 rounded-lg border p-3 ${
                      activeRec?.id === rec.id
                        ? 'border-indigo-300 bg-indigo-50/50'
                        : 'border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveRec(rec)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="line-clamp-2 text-xs font-medium text-slate-900">
                        {rec.summary}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {new Date(rec.created_at).toLocaleString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete recommendation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {sessionModal.open && (
        <SessionFormModal
          subjects={subjects}
          initialSession={sessionModal.initialSession}
          onClose={() => setSessionModal({ open: false, initialSession: null })}
          onSubmit={handleScheduleConfirm}
        />
      )}
    </div>
  );
}

