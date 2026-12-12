import { ArrowRight, CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DueDateIndicator, PriorityBadge } from '../tasks/TaskBadges';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export function UpcomingDeadlinesCard({ deadlines = [] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Upcoming Deadlines"
        description="Pending and in-progress tasks ordered by nearest due date."
        action={
          <Link to="/tasks">
            <Button variant="ghost" size="sm">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />
      <CardContent className="flex-1">
        {deadlines.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No upcoming deadlines"
            description="Tasks with future due dates will appear here automatically."
          />
        ) : (
          <div className="space-y-3">
            {deadlines.map((task) => {
              const color = task.subject?.color || '#4f46e5';

              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3.5 transition-colors hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {task.subject && (
                      <Link
                        to={`/subjects/${task.subject.id}`}
                        className="inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase"
                        style={{
                          borderColor: `${color}33`,
                          backgroundColor: `${color}14`,
                          color,
                        }}
                      >
                        {task.subject.subject_code}
                      </Link>
                    )}
                    <PriorityBadge priority={task.priority} />
                  </div>

                  <p className="text-sm font-semibold text-slate-900">{task.title}</p>

                  <div className="flex items-center justify-between gap-2">
                    <DueDateIndicator
                      dueDate={task.due_date}
                      status={task.status}
                      isOverdue={task.is_overdue}
                    />
                    <span className="text-[11px] font-medium text-slate-500">
                      {task.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

