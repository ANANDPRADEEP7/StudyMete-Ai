import {
  AlertCircle,
  BrainCircuit,
  Calendar,
  FolderOpen,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AiGeneratingState } from '../components/planner/AiGeneratingState';
import { DeletePlanModal } from '../components/planner/DeletePlanModal';
import { StudyPlanDisplay } from '../components/planner/StudyPlanDisplay';
import { toLocalDateString } from '../components/timetable/timetableUtils';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField } from '../components/ui/FormField';
import { StatusBadge } from '../components/ui/StatusBadge';
import studyPlanService from '../services/studyPlanService';
import subjectService from '../services/subjectService';

const PREPARATION_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const SESSION_DURATIONS = [25, 45, 60, 90, 120];

export function AiPlannerPage() {
  const [todayDate] = useState(() => toLocalDateString(new Date()));
  const [subjects, setSubjects] = useState([]);
  const [savedPlans, setSavedPlans] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);

  const [form, setForm] = useState({
    subject_id: '',
    subject_name: '',
    exam_date: '',
    available_hours_per_day: '3',
    topics: '',
    preparation_level: 'Intermediate',
    preferred_session_duration: '45',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [generating, setGenerating] = useState(false);

  const [activePlan, setActivePlan] = useState(null);
  const [activePlanSaved, setActivePlanSaved] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState(null);

  useEffect(() => {
    let active = true;

    Promise.all([subjectService.getSubjects(), studyPlanService.getPlans()])
      .then(([subjectsRes, plansRes]) => {
        if (!active) return;
        setSubjects(Array.isArray(subjectsRes.data) ? subjectsRes.data : []);
        const plans = Array.isArray(plansRes.data) ? plansRes.data : [];
        setSavedPlans(plans);
      })
      .catch(() => {
        // Handled cleanly on user actions
      })
      .finally(() => {
        if (active) setLoadingSaved(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshSavedPlans = useCallback(() => {
    return studyPlanService.getPlans().then((res) => {
      setSavedPlans(Array.isArray(res.data) ? res.data : []);
    });
  }, []);

  const handleSubjectSelect = (event) => {
    const selectedId = event.target.value;
    const match = subjects.find((s) => String(s.id) === selectedId);
    setForm((prev) => ({
      ...prev,
      subject_id: selectedId,
      subject_name: match ? match.subject_name : prev.subject_name,
    }));
    if (errors.subject_name) {
      setErrors((prev) => ({ ...prev, subject_name: undefined }));
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    setErrors({});
    setApiError('');

    const topicList = form.topics
      .split(/[\r\n,]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const clientErrors = {};
    if (form.subject_name.trim().length < 2) {
      clientErrors.subject_name = 'Subject name must be at least 2 characters.';
    }
    if (!form.exam_date) {
      clientErrors.exam_date = 'Exam date is required.';
    } else if (form.exam_date < todayDate) {
      clientErrors.exam_date = 'Exam date must be today or in the future.';
    }
    if (!form.available_hours_per_day || Number(form.available_hours_per_day) < 0.5) {
      clientErrors.available_hours_per_day = 'Enter at least 0.5 hours per day.';
    }
    if (topicList.length === 0) {
      clientErrors.topics = 'Enter at least one topic to study.';
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setGenerating(true);
    try {
      const res = await studyPlanService.generatePlan({
        subject_id: form.subject_id ? Number(form.subject_id) : null,
        subject_name: form.subject_name.trim(),
        exam_date: form.exam_date,
        available_hours_per_day: Number(form.available_hours_per_day),
        topics: topicList,
        preparation_level: form.preparation_level,
        preferred_session_duration: Number(form.preferred_session_duration),
      });

      setActivePlan(res.data);
      setActivePlanSaved(false);
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setApiError(err.message || 'Failed to generate AI study plan.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSavePlan = async (planToSave) => {
    setSavingPlan(true);
    setApiError('');
    try {
      const res = await studyPlanService.savePlan(planToSave);
      setActivePlan(res.data);
      setActivePlanSaved(true);
      await refreshSavedPlans();
    } catch (err) {
      setApiError(err.message || 'Failed to save study plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeletePlan = async (plan) => {
    await studyPlanService.deletePlan(plan.id);
    if (activePlan?.id === plan.id) {
      setActivePlan(null);
      setActivePlanSaved(false);
    }
    await refreshSavedPlans();
  };

  return (
    <div className="space-y-6">
      {/* Top Planner Form + Saved Plans Sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="AI Study Plan Generator"
            description="Generate a personalized daily schedule with topic distribution, practice, revision, and break recommendations."
            action={
              <StatusBadge tone="indigo">
                <Sparkles className="h-3 w-3" />
                Server-Side AI
              </StatusBadge>
            }
          />
          <CardContent>
            {apiError && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">AI Generation Error</p>
                  <p className="mt-0.5">{apiError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleGenerate} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="planner_subject_id"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Link Existing Subject (optional)
                  </label>
                  <select
                    id="planner_subject_id"
                    value={form.subject_id}
                    onChange={handleSubjectSelect}
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Custom subject name...</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.subject_code} — {subject.subject_name}
                      </option>
                    ))}
                  </select>
                </div>

                <FormField
                  id="subject_name"
                  name="subject_name"
                  label="Subject Name"
                  placeholder="e.g., Data Structures & Algorithms"
                  value={form.subject_name}
                  onChange={handleChange}
                  error={errors.subject_name}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  id="exam_date"
                  name="exam_date"
                  type="date"
                  min={todayDate}
                  label="Exam Date"
                  value={form.exam_date}
                  onChange={handleChange}
                  error={errors.exam_date}
                />

                <FormField
                  id="available_hours_per_day"
                  name="available_hours_per_day"
                  type="number"
                  min="0.5"
                  max="16"
                  step="0.5"
                  label="Hours / Day"
                  value={form.available_hours_per_day}
                  onChange={handleChange}
                  error={errors.available_hours_per_day}
                />

                <div>
                  <label
                    htmlFor="preparation_level"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Preparation Level
                  </label>
                  <select
                    id="preparation_level"
                    name="preparation_level"
                    value={form.preparation_level}
                    onChange={handleChange}
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {PREPARATION_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="preferred_session_duration"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Session Length
                  </label>
                  <select
                    id="preferred_session_duration"
                    name="preferred_session_duration"
                    value={form.preferred_session_duration}
                    onChange={handleChange}
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {SESSION_DURATIONS.map((mins) => (
                      <option key={mins} value={mins}>
                        {mins} minutes
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="topics"
                  className="block text-xs font-medium text-slate-700"
                >
                  Topics to Study (comma or line separated)
                </label>
                <textarea
                  id="topics"
                  name="topics"
                  rows={3}
                  placeholder="e.g., Binary Search Trees, Graph Traversals, Dijkstra's Algorithm, Dynamic Programming"
                  value={form.topics}
                  onChange={handleChange}
                  className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.topics
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                />
                {errors.topics && (
                  <p className="mt-1 text-xs text-rose-600">
                    {Array.isArray(errors.topics) ? errors.topics[0] : errors.topics}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-slate-400">
                  All AI requests are processed securely on the Laravel backend.
                </p>
                <Button type="submit" loading={generating}>
                  {!generating && <BrainCircuit className="h-4 w-4" />}
                  {generating ? 'Generating Plan...' : 'Generate AI Study Plan'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Previous Generated Plans */}
        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader
            title="Saved Study Plans"
            description="Previously generated plans stored in MySQL."
            action={
              <StatusBadge tone="neutral">
                {savedPlans.length} saved
              </StatusBadge>
            }
          />
          <CardContent className="flex-1">
            {loadingSaved ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                Loading saved plans...
              </div>
            ) : savedPlans.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No saved study plans yet"
                description="Generate an AI study plan and click Save Plan to store it in MySQL."
              />
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {savedPlans.map((plan) => {
                  const isSelected = activePlanSaved && activePlan?.id === plan.id;

                  return (
                    <div
                      key={plan.id}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                        isSelected
                          ? 'border-indigo-300 bg-indigo-50/50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActivePlan(plan);
                          setActivePlanSaved(true);
                          setApiError('');
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {plan.plan_title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-medium text-indigo-600">
                            {plan.subject_name}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Exam: {plan.exam_date}
                          </span>
                          <span>• {plan.preparation_level}</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingPlan(plan)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        aria-label={`Delete ${plan.plan_title}`}
                        title="Delete saved plan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Loading Animation OR Generated/Selected Plan Display */}
      {generating ? (
        <AiGeneratingState subjectName={form.subject_name} />
      ) : (
        activePlan && (
          <StudyPlanDisplay
            plan={activePlan}
            isSaved={activePlanSaved}
            saving={savingPlan}
            onSave={handleSavePlan}
            onDelete={(plan) => setDeletingPlan(plan)}
          />
        )
      )}

      {deletingPlan && (
        <DeletePlanModal
          plan={deletingPlan}
          onClose={() => setDeletingPlan(null)}
          onConfirm={handleDeletePlan}
        />
      )}
    </div>
  );
}

