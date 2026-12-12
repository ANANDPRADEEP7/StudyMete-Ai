import { ArrowRight, CalendarDays, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDuration, formatTime12h } from '../timetable/timetableUtils';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';

export function TodaysTimetableCard({ sessions = [] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Today's Timetable"
        description="Your scheduled study sessions for today."
        action={
          <Link to="/timetable">
            <Button variant="ghost" size="sm">
              Timetable <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />
      <CardContent className="flex-1">
        {sessions.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No sessions scheduled today"
            description="Add a study session in your weekly timetable to plan today."
            action={
              <Link to="/timetable">
                <Button variant="secondary" size="sm">
                  Open Timetable
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => {
              const color = session.subject?.color || '#4f46e5';

              return (
                <div
                  key={session.id}
                  style={{ borderLeftColor: color }}
                  className="rounded-xl border border-slate-200 border-l-4 bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold uppercase tracking-wide"
                      style={{ color }}
                    >
                      {session.subject?.subject_code || 'STUDY'}
                    </span>
                    <StatusBadge tone="neutral">
                      {formatDuration(session.duration_minutes)}
                    </StatusBadge>
                  </div>

                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {session.topic}
                  </p>

                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatTime12h(session.start_time)} – {formatTime12h(session.end_time)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

