import {
  BookOpen,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField } from '../components/ui/FormField';
import { StatusBadge } from '../components/ui/StatusBadge';
import aiService from '../services/aiService';
import subjectService from '../services/subjectService';

const SUMMARY_LENGTHS = ['Brief', 'Detailed'];

export function AiSummarizerPage() {
  const [subjects, setSubjects] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [activeSummary, setActiveSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    subject_id: '',
    title: '',
    summary_length: 'Detailed',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([subjectService.getSubjects(), aiService.getSummaries()])
      .then(([subjRes, sumRes]) => {
        if (!active) return;
        setSubjects(Array.isArray(subjRes.data) ? subjRes.data : []);
        const list = Array.isArray(sumRes.data) ? sumRes.data : [];
        setSummaries(list);
        if (list.length > 0) setActiveSummary(list[0]);
      })
      .catch(() => {
        // Surfaced on interaction
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSummarize = async (event) => {
    event.preventDefault();
    setErrors({});
    setApiError('');

    if (form.notes.trim().length < 30) {
      setErrors({
        notes: 'Please paste at least 30 characters of study notes to summarize.',
      });
      return;
    }

    setSummarizing(true);
    try {
      const res = await aiService.summarizeNotes({
        subject_id: form.subject_id ? Number(form.subject_id) : null,
        title: form.title.trim() || null,
        summary_length: form.summary_length,
        notes: form.notes.trim(),
      });

      const created = res.data;
      setSummaries((prev) => [created, ...prev]);
      setActiveSummary(created);
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setApiError(err.message || 'Unable to summarize notes.');
    } finally {
      setSummarizing(false);
    }
  };

  const handleDelete = async (id, event) => {
    event.stopPropagation();
    setApiError('');
    try {
      await aiService.deleteSummary(id);
      setSummaries((prev) => {
        const remaining = prev.filter((s) => s.id !== id);
        if (activeSummary?.id === id) {
          setActiveSummary(remaining[0] ?? null);
        }
        return remaining;
      });
    } catch (err) {
      setApiError(err.message || 'Failed to delete summary.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Input Form */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="AI Notes Summarizer"
            description="Paste lecture notes or textbook excerpts to generate concise summaries and key points."
          />
          <CardContent>
            {apiError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {apiError}
              </div>
            )}

            <form onSubmit={handleSummarize} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField
                  id="summary_title"
                  name="title"
                  label="Title (optional)"
                  placeholder="e.g., Operating Systems Ch. 3"
                  className="sm:col-span-2"
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  error={errors.title}
                />

                <div>
                  <label
                    htmlFor="summary_length"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Summary Style
                  </label>
                  <select
                    id="summary_length"
                    value={form.summary_length}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, summary_length: e.target.value }))
                    }
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {SUMMARY_LENGTHS.map((len) => (
                      <option key={len} value={len}>
                        {len}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="summary_subject"
                  className="block text-xs font-medium text-slate-700"
                >
                  Subject (optional)
                </label>
                <select
                  id="summary_subject"
                  value={form.subject_id}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, subject_id: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">General Notes</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_code} — {s.subject_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="notes_input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Study Notes
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {form.notes.length} characters
                  </span>
                </div>
                <textarea
                  id="notes_input"
                  rows={7}
                  placeholder="Paste your lecture notes, definitions, or reading passages here (minimum 30 characters)..."
                  value={form.notes}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, notes: e.target.value }));
                    if (errors.notes) setErrors({});
                  }}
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

              <div className="flex justify-end">
                <Button type="submit" loading={summarizing}>
                  {!summarizing && <Sparkles className="h-4 w-4" />}
                  {summarizing ? 'Summarizing...' : 'Summarize Notes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Saved Summaries List */}
        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader
            title="Saved Note Summaries"
            description="Previously summarized study notes."
            action={<StatusBadge tone="neutral">{summaries.length} saved</StatusBadge>}
          />
          <CardContent className="flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                Loading summaries...
              </div>
            ) : summaries.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No summaries saved yet"
                description="Paste study notes to extract a concise summary, key points, and review questions."
              />
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {summaries.map((item) => {
                  const isActive = activeSummary?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setActiveSummary(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setActiveSummary(item)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-indigo-300 bg-indigo-50/50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {item.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          {item.subject && (
                            <span className="font-semibold text-indigo-600">
                              {item.subject.subject_code}
                            </span>
                          )}
                          <span>{item.summary_length}</span>
                          <span>• {item.important_points?.length || 0} key points</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(item.id, e)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Selected Summary Display */}
      {activeSummary && (
        <div className="space-y-6">
          <Card className="border-indigo-200">
            <CardHeader
              title={activeSummary.title}
              description={`Generated ${new Date(activeSummary.created_at).toLocaleString()} • ${activeSummary.summary_length} summary`}
              action={
                activeSummary.subject && (
                  <StatusBadge tone="indigo">
                    {activeSummary.subject.subject_code}
                  </StatusBadge>
                )
              }
            />
            <CardContent className="space-y-5">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  <BookOpen className="h-3.5 w-3.5" />
                  Concise Summary
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {activeSummary.concise_summary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Important Points
                </h3>
                <ul className="mt-2 space-y-2">
                  {(activeSummary.important_points || []).map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {Array.isArray(activeSummary.key_terms) && activeSummary.key_terms.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Key Terms & Concepts
                  </h3>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {activeSummary.key_terms.map((kt, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-white p-3"
                      >
                        <p className="text-xs font-bold text-slate-900">{kt.term}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{kt.definition}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(activeSummary.review_questions) &&
                activeSummary.review_questions.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                      <HelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                      Self-Check Review Questions
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      {activeSummary.review_questions.map((q, idx) => (
                        <li key={idx} className="text-xs text-slate-700">
                          {idx + 1}. {q}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

