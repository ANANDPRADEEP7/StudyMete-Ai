import { X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { TASK_PRIORITIES, TASK_STATUSES } from './taskConstants';

export function TaskFormModal({
  subjects = [],
  initialTask = null,
  defaultSubjectId = '',
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialTask);

  const [form, setForm] = useState(() => ({
    subject_id: String(
      initialTask?.subject_id || defaultSubjectId || subjects[0]?.id || ''
    ),
    title: initialTask?.title || '',
    description: initialTask?.description || '',
    start_date: initialTask?.start_date || '',
    due_date: initialTask?.due_date || '',
    priority: initialTask?.priority || 'Medium',
    status: initialTask?.status || 'Pending',
  }));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setServerError('');

    const clientErrors = {};
    if (!form.subject_id) {
      clientErrors.subject_id = 'Please select a subject.';
    }
    if (form.title.trim().length < 2) {
      clientErrors.title = 'Task title must be at least 2 characters.';
    }
    if (form.start_date && form.due_date && form.due_date < form.start_date) {
      clientErrors.due_date = 'Due date must be on or after the start date.';
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        subject_id: Number(form.subject_id),
        title: form.title.trim(),
        description: form.description.trim() || null,
        start_date: form.start_date || null,
        due_date: form.due_date || null,
        priority: form.priority,
        status: form.status,
      });
      onClose();
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Unable to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="task-modal-title" className="text-base font-semibold text-slate-900">
              {isEditing ? 'Edit Study Task' : 'Add Study Task'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? 'Update task details, dates, priority, or status.'
                : 'Plan your assignment, reading, or exam preparation.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {subjects.length === 0 ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              Create a subject before adding tasks
            </p>
            <p className="text-xs text-slate-500">
              Every study task belongs to one of your subjects.
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
              <Link to="/subjects">
                <Button size="sm">Go to Subjects</Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
            {serverError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {serverError}
              </div>
            )}

            <div>
              <label
                htmlFor="subject_id"
                className="block text-xs font-medium text-slate-700"
              >
                Subject
              </label>
              <select
                id="subject_id"
                name="subject_id"
                value={form.subject_id}
                onChange={handleChange}
                className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.subject_id
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              >
                <option value="">Select a subject...</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.subject_code} — {subject.subject_name}
                  </option>
                ))}
              </select>
              {errors.subject_id && (
                <p className="mt-1 text-xs text-rose-600">
                  {Array.isArray(errors.subject_id)
                    ? errors.subject_id[0]
                    : errors.subject_id}
                </p>
              )}
            </div>

            <FormField
              id="title"
              name="title"
              label="Task Title"
              placeholder="e.g., Complete Chapter 4 Practice Set"
              value={form.title}
              onChange={handleChange}
              error={errors.title}
            />

            <div>
              <label
                htmlFor="task_description"
                className="block text-xs font-medium text-slate-700"
              >
                Description (optional)
              </label>
              <textarea
                id="task_description"
                name="description"
                rows={3}
                placeholder="Notes, chapters, or submission checklist..."
                value={form.description}
                onChange={handleChange}
                className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.description
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-600">
                  {Array.isArray(errors.description)
                    ? errors.description[0]
                    : errors.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="start_date"
                name="start_date"
                type="date"
                label="Start Date (optional)"
                value={form.start_date}
                onChange={handleChange}
                error={errors.start_date}
              />

              <FormField
                id="due_date"
                name="due_date"
                type="date"
                label="Due Date (optional)"
                value={form.due_date}
                onChange={handleChange}
                error={errors.due_date}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="priority"
                  className="block text-xs font-medium text-slate-700"
                >
                  Priority
                </label>
                <select
                  id="priority"
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {TASK_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="status"
                  className="block text-xs font-medium text-slate-700"
                >
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <Button variant="secondary" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                {submitting
                  ? isEditing
                    ? 'Saving...'
                    : 'Creating...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Task'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
