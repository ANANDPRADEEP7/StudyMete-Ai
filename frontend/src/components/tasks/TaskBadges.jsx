import { AlertCircle, Calendar, Clock, Flag, Loader2 } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { getDueState, TASK_PRIORITIES, TASK_STATUSES } from './taskConstants';

const PRIORITY_TONES = {
  High: 'error',
  Medium: 'warning',
  Low: 'neutral',
};

const STATUS_STYLES = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-800',
  'In Progress': 'border-indigo-200 bg-indigo-50 text-indigo-800',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

export function PriorityBadge({ priority }) {
  const normalized =
    TASK_PRIORITIES.find((p) => p.toLowerCase() === String(priority || '').toLowerCase()) ||
    'Medium';

  return (
    <StatusBadge tone={PRIORITY_TONES[normalized] ?? 'neutral'}>
      <Flag className="h-3 w-3" />
      {normalized}
    </StatusBadge>
  );
}

export function DueDateIndicator({ dueDate, status, isOverdue }) {
  const dueState = getDueState(dueDate, status, isOverdue);

  if (dueState.kind === 'none') {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
        <Calendar className="h-3.5 w-3.5" />
        No due date
      </span>
    );
  }

  if (dueState.kind === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
        <AlertCircle className="h-3.5 w-3.5" />
        Overdue ({dueState.formatted})
      </span>
    );
  }

  if (dueState.kind === 'today') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
        <Clock className="h-3.5 w-3.5" />
        Due Today
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
      <Calendar className="h-3.5 w-3.5 text-slate-400" />
      {dueState.formatted}
    </span>
  );
}

export function TaskStatusSelect({ value, updating = false, onChange }) {
  const normalized =
    TASK_STATUSES.find((s) => s.toLowerCase() === String(value || '').toLowerCase()) ||
    'Pending';
  const colorClass = STATUS_STYLES[normalized] ?? STATUS_STYLES.Pending;

  return (
    <div className="relative inline-flex items-center">
      <select
        value={normalized}
        disabled={updating}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Task status"
        className={`rounded-lg border px-2.5 py-1 pr-7 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 cursor-pointer ${colorClass}`}
      >
        {TASK_STATUSES.map((status) => (
          <option key={status} value={status} className="bg-white text-slate-900">
            {status}
          </option>
        ))}
      </select>
      {updating && (
        <Loader2 className="pointer-events-none ml-1.5 h-3.5 w-3.5 animate-spin text-indigo-600" />
      )}
    </div>
  );
}
