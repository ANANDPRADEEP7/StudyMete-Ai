import { toLocalDateString } from '../timetable/timetableUtils';

export const TASK_PRIORITIES = ['Low', 'Medium', 'High'];
export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];

export function getDueState(dueDate, status, isOverdue) {
  if (!dueDate) {
    return { kind: 'none', formatted: '' };
  }

  const today = toLocalDateString(new Date());
  const completed = String(status).toLowerCase() === 'completed';
  const overdue = !completed && (isOverdue ?? dueDate < today);
  const dueToday = !completed && dueDate === today;

  const formatted = new Date(`${dueDate}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (overdue) return { kind: 'overdue', formatted };
  if (dueToday) return { kind: 'today', formatted };
  return { kind: 'scheduled', formatted };
}
