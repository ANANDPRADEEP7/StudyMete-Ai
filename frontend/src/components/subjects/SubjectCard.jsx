import { ArrowRight, CheckSquare, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../ui/Card';

export function SubjectCard({ subject, onEdit, onDelete }) {
  const taskCount = subject.tasks_count ?? 0;

  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      {/* Top color bar */}
      <div className="h-1.5 w-full" style={{ backgroundColor: subject.color || '#4f46e5' }} />

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide"
              style={{
                borderColor: `${subject.color || '#4f46e5'}33`,
                backgroundColor: `${subject.color || '#4f46e5'}14`,
                color: subject.color || '#4f46e5',
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: subject.color || '#4f46e5' }}
              />
              {subject.subject_code}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(subject)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label={`Edit ${subject.subject_name}`}
                title="Edit subject"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(subject)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                aria-label={`Delete ${subject.subject_name}`}
                title="Delete subject"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <Link
            to={`/subjects/${subject.id}`}
            className="mt-3 block text-base font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
          >
            {subject.subject_name}
          </Link>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {subject.description || 'No description provided for this subject.'}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <CheckSquare className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
            </span>
          </div>

          <Link
            to={`/subjects/${subject.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
