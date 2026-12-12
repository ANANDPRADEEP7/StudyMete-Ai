import { X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';

const COLOR_PRESETS = [
  '#4f46e5',
  '#0284c7',
  '#059669',
  '#d97706',
  '#e11d48',
  '#7c3aed',
  '#0f766e',
  '#475569',
];

export function SubjectFormModal({ initialSubject = null, onClose, onSubmit }) {
  const isEditing = Boolean(initialSubject);

  const [form, setForm] = useState(() => ({
    subject_name: initialSubject?.subject_name || '',
    subject_code: initialSubject?.subject_code || '',
    description: initialSubject?.description || '',
    color: initialSubject?.color || '#4f46e5',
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
    if (form.subject_name.trim().length < 2) {
      clientErrors.subject_name = 'Subject name must be at least 2 characters.';
    }
    if (form.subject_code.trim().length < 2) {
      clientErrors.subject_code = 'Subject code must be at least 2 characters.';
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(form.color.trim())) {
      clientErrors.color = 'Please choose a valid hex color (e.g. #4f46e5).';
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        subject_name: form.subject_name.trim(),
        subject_code: form.subject_code.trim().toUpperCase(),
        description: form.description.trim() || null,
        color: form.color.trim(),
      });
      onClose();
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Unable to save subject.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="subject-modal-title" className="text-base font-semibold text-slate-900">
              {isEditing ? 'Edit Subject' : 'Add New Subject'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? 'Update subject details and color coding.'
                : 'Organize your study materials and tasks by subject.'}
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
          {serverError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              id="subject_name"
              name="subject_name"
              label="Subject Name"
              placeholder="e.g., Data Structures"
              className="sm:col-span-2"
              value={form.subject_name}
              onChange={handleChange}
              error={errors.subject_name}
            />

            <FormField
              id="subject_code"
              name="subject_code"
              label="Subject Code"
              placeholder="e.g., CS201"
              value={form.subject_code}
              onChange={handleChange}
              error={errors.subject_code}
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-xs font-medium text-slate-700"
            >
              Description (optional)
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              placeholder="Course topics, textbook, or exam scope..."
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
                {Array.isArray(errors.description) ? errors.description[0] : errors.description}
              </p>
            )}
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">Color Tag</span>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, color: preset }))}
                  className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                    form.color.toLowerCase() === preset.toLowerCase()
                      ? 'scale-110 border-slate-900 ring-2 ring-slate-900/15'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset }}
                  aria-label={`Select color ${preset}`}
                />
              ))}

              <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                <input
                  type="color"
                  aria-label="Custom color picker"
                  value={/^#[0-9A-Fa-f]{6}$/.test(form.color) ? form.color : '#4f46e5'}
                  onChange={(e) => setForm((prev) => ({ ...prev, color: e.target.value }))}
                  className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="font-mono text-xs text-slate-600">{form.color}</span>
              </div>
            </div>
            {errors.color && (
              <p className="mt-1 text-xs text-rose-600">
                {Array.isArray(errors.color) ? errors.color[0] : errors.color}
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
                  : 'Creating...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Subject'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

