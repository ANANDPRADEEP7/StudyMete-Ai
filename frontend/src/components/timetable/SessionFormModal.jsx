import { X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { toLocalDateString } from './timetableUtils';

function addOneHour(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const nextH = Math.min(23, (h || 9) + 1);
  return `${String(nextH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
}

export function SessionFormModal({
  subjects = [],
  initialSession = null,
  defaultDate = '',
  defaultStartTime = '09:00',
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialSession?.id);

  const [form, setForm] = useState(() => {
    const start = initialSession?.start_time || defaultStartTime || '09:00';
    return {
      subject_id: String(initialSession?.subject_id || subjects[0]?.id || ''),
      study_date: initialSession?.study_date || defaultDate || toLocalDateString(new Date()),
      start_time: start,
      end_time: initialSession?.end_time || addOneHour(start),
      topic: initialSession?.topic || '',
      notes: initialSession?.notes || '',
    };
  });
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
    if (!form.subject_id) clientErrors.subject_id = 'Please select a subject.';
    if (!form.study_date) clientErrors.study_date = 'Study date is required.';
    if (!form.start_time) clientErrors.start_time = 'Start time is required.';
    if (!form.end_time) clientErrors.end_time = 'End time is required.';
    if (form.start_time && form.end_time && form.end_time <= form.start_time) {
      clientErrors.end_time = 'End time must be after the start time.';
    }
    if (form.topic.trim().length < 2) {
      clientErrors.topic = 'Topic must be at least 2 characters.';
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        subject_id: Number(form.subject_id),
        study_date: form.study_date,
        start_time: form.start_time,
        end_time: form.end_time,
        topic: form.topic.trim(),
        notes: form.notes.trim() || null,
      });
      onClose();
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Unable to save study session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="session-modal-title" className="text-base font-semibold text-slate-900">
              {isEditing ? 'Edit Study Session' : 'Schedule Study Session'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? 'Adjust date, time slot, subject, or topic.'
                : 'Add a focused study block to your weekly timetable.'}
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
              Create a subject before scheduling sessions
            </p>
            <p className="text-xs text-slate-500">
              Study timetable sessions are color-coded by subject.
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
                htmlFor="session_subject_id"
                className="block text-xs font-medium text-slate-700"
              >
                Subject
              </label>
              <select
                id="session_subject_id"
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
              id="topic"
              name="topic"
              label="Study Topic"
              placeholder="e.g., Graph Algorithms & Dijkstra's Proof"
              value={form.topic}
              onChange={handleChange}
              error={errors.topic}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                id="study_date"
                name="study_date"
                type="date"
                label="Date"
                value={form.study_date}
                onChange={handleChange}
                error={errors.study_date}
              />

              <FormField
                id="start_time"
                name="start_time"
                type="time"
                label="Start Time"
                value={form.start_time}
                onChange={handleChange}
                error={errors.start_time}
              />

              <FormField
                id="end_time"
                name="end_time"
                type="time"
                label="End Time"
                value={form.end_time}
                onChange={handleChange}
                error={errors.end_time}
              />
            </div>

            <div>
              <label
                htmlFor="session_notes"
                className="block text-xs font-medium text-slate-700"
              >
                Notes (optional)
              </label>
              <textarea
                id="session_notes"
                name="notes"
                rows={3}
                placeholder="Chapters to cover, practice sets, or study goals..."
                value={form.notes}
                onChange={handleChange}
                className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.notes
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.notes && (
                <p className="mt-1 text-xs text-rose-600">
                  {Array.isArray(errors.notes) ? errors.notes[0] : errors.notes}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <Button variant="secondary" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                {submitting
                  ? isEditing
                    ? 'Saving...'
                    : 'Scheduling...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Schedule Session'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

