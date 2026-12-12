import { Calendar, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { formatDuration, formatTime12h, parseLocalDate } from './timetableUtils';

function SessionAgendaList({
  sessions,
  emptyTitle,
  emptyDescription,
  onAdd,
  onEdit,
  onDelete,
}) {
  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title={emptyTitle}
        description={emptyDescription}
        action={
          onAdd && (
            <Button size="sm" onClick={onAdd}>
              <Plus className="h-4 w-4" />
              Schedule Session
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {sessions.map((session) => {
        const color = session.subject?.color || '#4f46e5';

        return (
          <div
            key={session.id}
            style={{ borderLeftColor: color }}
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 border-l-4 bg-white p-3.5"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: `${color}14`,
                    color,
                  }}
                >
                  {session.subject?.subject_code || 'STUDY'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {formatTime12h(session.start_time)} – {formatTime12h(session.end_time)}
                </span>
                <StatusBadge tone="neutral">
                  {formatDuration(session.duration_minutes)}
                </StatusBadge>
              </div>

              <p className="text-sm font-semibold text-slate-900">{session.topic}</p>
              {session.notes && (
                <p className="text-xs text-slate-500">{session.notes}</p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(session)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label={`Edit ${session.topic}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(session)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                aria-label={`Delete ${session.topic}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DailySchedulePanel({
  selectedDate,
  todayDate,
  weekSessions,
  todaySessions,
  onQuickAdd,
  onEditSession,
  onDeleteSession,
}) {
  const selectedDaySessions = weekSessions.filter((s) => s.study_date === selectedDate);
  const selectedLabel = parseLocalDate(selectedDate).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const todayMinutes = todaySessions.reduce(
    (sum, s) => sum + (Number(s.duration_minutes) || 0),
    0
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Today's Schedule (always visible from /api/v1/study-sessions/today) */}
      <Card>
        <CardHeader
          title="Today's Schedule"
          description="Live study blocks scheduled for today."
          action={
            <div className="flex items-center gap-2">
              <StatusBadge tone="indigo">{formatDuration(todayMinutes)}</StatusBadge>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onQuickAdd(todayDate, '09:00')}
              >
                <Plus className="h-3.5 w-3.5" /> Add Today
              </Button>
            </div>
          }
        />
        <CardContent>
          <SessionAgendaList
            sessions={todaySessions}
            emptyTitle="Nothing scheduled for today"
            emptyDescription="Add a study session to organize today's study time."
            onAdd={() => onQuickAdd(todayDate, '09:00')}
            onEdit={onEditSession}
            onDelete={onDeleteSession}
          />
        </CardContent>
      </Card>

      {/* Selected Day Schedule */}
      <Card>
        <CardHeader
          title={`Daily Schedule: ${selectedLabel}`}
          description="Click any day header in the weekly calendar to inspect its schedule."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onQuickAdd(selectedDate, '09:00')}
            >
              <Plus className="h-3.5 w-3.5" /> Add to Day
            </Button>
          }
        />
        <CardContent>
          <SessionAgendaList
            sessions={selectedDaySessions}
            emptyTitle={`No sessions on ${selectedLabel}`}
            emptyDescription="Click any time slot in the calendar or press Add to Day."
            onAdd={() => onQuickAdd(selectedDate, '09:00')}
            onEdit={onEditSession}
            onDelete={onDeleteSession}
          />
        </CardContent>
      </Card>
    </div>
  );
}

