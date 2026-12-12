import { CalendarDays, Clock, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDuration, formatTime12h } from '../timetable/timetableUtils';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';

export function StudyHistoryList({
  sessions = [],
  subjects = [],
  selectedSubjectId = '',
  onSubjectFilterChange,
}) {
  return (
    <Card>
      <CardHeader
        title="Study History"
        description="Chronological log of your scheduled study sessions."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {onSubjectFilterChange && (
              <select
                value={selectedSubjectId}
                onChange={(e) => onSubjectFilterChange(e.target.value)}
                aria-label="Filter study history by subject"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Subjects</option>
                {subjects.map((subj) => (
                  <option key={subj.subject_id} value={subj.subject_id}>
                    {subj.subject_code} — {subj.subject_name}
                  </option>
                ))}
              </select>
            )}
            <Link to="/timetable">
              <Button variant="ghost" size="sm">
                Open Timetable
              </Button>
            </Link>
          </div>
        }
      />
      <CardContent>
        {sessions.length === 0 ? (
          <EmptyState
            icon={History}
            title={
              selectedSubjectId
                ? 'No study sessions for this subject'
                : 'No study history recorded yet'
            }
            description="Schedule study blocks in your timetable to build a real study history."
            action={
              <Link to="/timetable">
                <Button variant="secondary" size="sm">
                  Go to Timetable
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {sessions.map((session) => {
              const color = session.subject?.color || '#4f46e5';

              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {session.subject && (
                        <span
                          className="rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            borderColor: `${color}33`,
                            backgroundColor: `${color}14`,
                            color,
                          }}
                        >
                          {session.subject.subject_code}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        {session.study_date}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {formatTime12h(session.start_time)} – {formatTime12h(session.end_time)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900">
                      {session.topic}
                    </p>
                    {session.notes && (
                      <p className="text-xs text-slate-500">{session.notes}</p>
                    )}
                  </div>

                  <StatusBadge tone="indigo" className="self-start sm:self-center">
                    {formatDuration(session.duration_minutes)}
                  </StatusBadge>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

