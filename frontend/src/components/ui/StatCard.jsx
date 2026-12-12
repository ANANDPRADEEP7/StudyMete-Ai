import { Card, CardContent } from './Card';

export function StatCard({ label, value, helper, icon: Icon, badge }) {
  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardContent className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          {helper && <p className="mt-1 truncate text-xs text-slate-500">{helper}</p>}
          {badge && <div className="mt-2.5">{badge}</div>}
        </div>
        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

