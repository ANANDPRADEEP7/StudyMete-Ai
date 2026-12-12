import { ArrowRight, BookMarked, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export function SubjectProgressCards({ subjects = [] }) {
  return (
    <Card>
      <CardHeader
        title="Subject-Wise Progress"
        description="Task completion percentage and logged study hours per subject."
        action={
          <Link to="/subjects">
            <Button variant="ghost" size="sm">
              Manage Subjects <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />
      <CardContent>
        {subjects.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No subjects found"
            description="Create subjects and tasks to monitor progress for each course."
            action={
              <Link to="/subjects">
                <Button size="sm">Add Subject</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject) => {
              const color = subject.color || '#4f46e5';

              return (
                <Link
                  key={subject.subject_id}
                  to={`/subjects/${subject.subject_id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase"
                      style={{
                        borderColor: `${color}33`,
                        backgroundColor: `${color}14`,
                        color,
                      }}
                    >
                      {subject.subject_code}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {subject.completion_percentage}%
                    </span>
                  </div>

                  <p className="mt-2 truncate text-sm font-semibold text-slate-900">
                    {subject.subject_name}
                  </p>

                  {/* Progress bar */}
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, subject.completion_percentage))}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {subject.completed_tasks}/{subject.total_tasks} tasks done
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {subject.study_hours}h ({subject.sessions_count} sessions)
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

