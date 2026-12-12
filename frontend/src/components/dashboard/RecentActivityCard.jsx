import { Activity, BookMarked, CalendarDays, CheckSquare } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

const TYPE_ICONS = {
  subject: { icon: BookMarked, bg: 'bg-indigo-50 text-indigo-600' },
  task: { icon: CheckSquare, bg: 'bg-emerald-50 text-emerald-600' },
  session: { icon: CalendarDays, bg: 'bg-sky-50 text-sky-600' },
};

export function RecentActivityCard({ activities = [] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Recent Activity"
        description="Latest updates across your subjects, tasks, and timetable."
      />
      <CardContent className="flex-1">
        {activities.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No recent activity yet"
            description="Your recent subjects, tasks, and study sessions will appear here."
          />
        ) : (
          <div className="space-y-3">
            {activities.map((item) => {
              const config = TYPE_ICONS[item.type] ?? TYPE_ICONS.task;
              const Icon = config.icon;

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.bg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500">{item.action}</p>
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      {item.meta && <span>{item.meta}</span>}
                      {item.timestamp && (
                        <span>
                          • {new Date(item.timestamp).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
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

