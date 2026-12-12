import {
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Lightbulb,
  Repeat,
  Target,
  Trash2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';

const SESSION_TYPE_META = {
  study: {
    label: 'Study',
    tone: 'indigo',
    icon: BookOpen,
  },
  practice: {
    label: 'Practice',
    tone: 'warning',
    icon: Flame,
  },
  revision: {
    label: 'Revision',
    tone: 'success',
    icon: Repeat,
  },
};

const PRIORITY_TONE = {
  High: 'error',
  Medium: 'warning',
  Low: 'neutral',
};

export function StudyPlanDisplay({
  plan,
  isSaved = false,
  saving = false,
  onSave,
  onDelete,
}) {
  if (!plan) return null;

  const planData = plan.plan_data || {};
  const topicDistribution = Array.isArray(planData.topic_distribution)
    ? planData.topic_distribution
    : [];
  const dailySchedules = Array.isArray(planData.daily_schedules)
    ? planData.daily_schedules
    : [];
  const finalRevision = Array.isArray(planData.final_revision_schedule)
    ? planData.final_revision_schedule
    : [];
  const studyTips = Array.isArray(planData.study_tips) ? planData.study_tips : [];

  return (
    <div className="space-y-6">
      {/* Plan Header Banner */}
      <Card className="overflow-hidden border-indigo-200">
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-6 text-white">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 border border-indigo-400/30">
                  {plan.subject_name}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
                  {plan.preparation_level}
                </span>
                {plan.ai_model && (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-slate-300">
                    {plan.ai_model}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold tracking-tight text-white">
                {plan.plan_title}
              </h2>

              {plan.summary && (
                <p className="max-w-3xl text-xs leading-relaxed text-slate-300">
                  {plan.summary}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-indigo-300" />
                  {plan.start_date} → Exam: <strong>{plan.exam_date}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-indigo-300" />
                  {plan.available_hours_per_day}h/day • {plan.preferred_session_duration} min
                  blocks
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isSaved ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200">
                    <BookmarkCheck className="h-4 w-4" />
                    Saved in MySQL
                  </span>
                  {onDelete && (
                    <Button variant="danger" size="sm" onClick={() => onDelete(plan)}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  )}
                </>
              ) : (
                onSave && (
                  <Button onClick={() => onSave(plan)} loading={saving}>
                    {!saving && <BookmarkPlus className="h-4 w-4" />}
                    {saving ? 'Saving Plan...' : 'Save Plan'}
                  </Button>
                )
              )}
            </div>
          </div>
        </div>

        {plan.break_strategy && (
          <div className="flex items-start gap-3 border-t border-slate-100 bg-amber-50/60 px-6 py-3.5 text-xs text-amber-900">
            <Coffee className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">Break Strategy: </span>
              <span>{plan.break_strategy}</span>
            </div>
          </div>
        )}
      </Card>

      {/* Topic-Wise Distribution */}
      <Card>
        <CardHeader
          title="Topic-Wise Study Distribution"
          description="Hours and priority allocated across your syllabus topics."
        />
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topicDistribution.map((item, idx) => (
            <div
              key={`${item.topic}-${idx}`}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{item.topic}</p>
                <StatusBadge tone={PRIORITY_TONE[item.priority] ?? 'indigo'}>
                  {item.priority || 'Focus'}
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs font-bold text-indigo-600">
                {item.allocated_hours} hrs allocated
              </p>
              {item.rationale && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {item.rationale}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Daily Study Schedules */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Daily Study Schedule ({dailySchedules.length}{' '}
              {dailySchedules.length === 1 ? 'Day' : 'Days'})
            </h3>
            <p className="text-xs text-slate-500">
              All scheduled dates stay strictly on or before {plan.exam_date}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {dailySchedules.map((day) => {
            const objectives = Array.isArray(day.learning_objectives)
              ? day.learning_objectives
              : [];
            const sessions = Array.isArray(day.sessions) ? day.sessions : [];

            return (
              <Card key={`${day.day_number}-${day.date}`} className="flex flex-col">
                <CardHeader
                  title={`Day ${day.day_number}: ${day.focus_theme || 'Study Focus'}`}
                  description={day.date}
                  action={
                    <StatusBadge tone="indigo">
                      {sessions.length}{' '}
                      {sessions.length === 1 ? 'session' : 'sessions'}
                    </StatusBadge>
                  }
                />
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-4">
                    {/* Learning Objectives */}
                    <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                        <Target className="h-3.5 w-3.5" />
                        Learning Objectives
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {objectives.map((obj, oIdx) => (
                          <li
                            key={oIdx}
                            className="flex items-start gap-1.5 text-xs text-slate-700"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Sessions (study, practice, revision) */}
                    <div className="space-y-2">
                      {sessions.map((session, sIdx) => {
                        const typeKey = String(session.type || 'study').toLowerCase();
                        const meta = SESSION_TYPE_META[typeKey] ?? SESSION_TYPE_META.study;
                        const Icon = meta.icon;

                        return (
                          <div
                            key={sIdx}
                            className="rounded-lg border border-slate-200 bg-white p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <StatusBadge tone={meta.tone}>
                                  <Icon className="h-3 w-3" />
                                  {meta.label}
                                </StatusBadge>
                                <span className="text-xs font-semibold text-slate-900">
                                  {session.topic}
                                </span>
                              </div>
                              <span className="text-[11px] font-medium text-slate-500">
                                {session.duration_minutes} min
                                {session.break_after_minutes
                                  ? ` • ${session.break_after_minutes}m break`
                                  : ''}
                              </span>
                            </div>
                            {session.activity && (
                              <p className="mt-1.5 text-xs text-slate-600">
                                {session.activity}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {day.breaks_recommendation && (
                    <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <Coffee className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>{day.breaks_recommendation}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Final Revision Schedule */}
      <Card>
        <CardHeader
          title="Final Revision Schedule"
          description="High-yield revision and mock practice leading up to your exam day."
        />
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {finalRevision.map((rev, idx) => (
            <div
              key={`${rev.date}-${idx}`}
              className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <StatusBadge tone="success">{rev.date}</StatusBadge>
              </div>
              <p className="text-sm font-bold text-slate-900">{rev.focus}</p>
              {Array.isArray(rev.revision_topics) && rev.revision_topics.length > 0 && (
                <p className="text-xs text-slate-600">
                  <strong>Topics:</strong> {rev.revision_topics.join(', ')}
                </p>
              )}
              {rev.mock_practice && (
                <p className="text-xs text-slate-600">
                  <strong>Practice:</strong> {rev.mock_practice}
                </p>
              )}
              {Array.isArray(rev.checklist) && rev.checklist.length > 0 && (
                <ul className="space-y-1 border-t border-emerald-200/70 pt-2">
                  {rev.checklist.map((item, cIdx) => (
                    <li
                      key={cIdx}
                      className="flex items-start gap-1.5 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Study Tips */}
      {studyTips.length > 0 && (
        <Card>
          <CardHeader title="Personalized Study Tips" />
          <CardContent className="space-y-2">
            {studyTips.map((tip, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 text-xs text-slate-700"
              >
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{tip}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

