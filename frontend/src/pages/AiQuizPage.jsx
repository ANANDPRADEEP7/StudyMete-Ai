import {
  Award,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField } from '../components/ui/FormField';
import { StatusBadge } from '../components/ui/StatusBadge';
import aiService from '../services/aiService';
import subjectService from '../services/subjectService';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const QUESTION_COUNTS = [3, 5, 8, 10];

export function AiQuizPage() {
  const [subjects, setSubjects] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    subject_id: '',
    topic: '',
    difficulty: 'Medium',
    question_count: '5',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [generating, setGenerating] = useState(false);

  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([subjectService.getSubjects(), aiService.getQuizzes()])
      .then(([subjRes, quizRes]) => {
        if (!active) return;
        setSubjects(Array.isArray(subjRes.data) ? subjRes.data : []);
        const list = Array.isArray(quizRes.data) ? quizRes.data : [];
        setQuizzes(list);
        if (list.length > 0) {
          setActiveQuiz(list[0]);
          setSelectedAnswers(list[0].user_answers || {});
        }
      })
      .catch(() => {
        // Surfaced on actions
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (event) => {
    event.preventDefault();
    setErrors({});
    setApiError('');

    if (form.topic.trim().length < 2) {
      setErrors({ topic: 'Please enter a study topic (at least 2 characters).' });
      return;
    }

    setGenerating(true);
    try {
      const res = await aiService.generateQuiz({
        subject_id: form.subject_id ? Number(form.subject_id) : null,
        topic: form.topic.trim(),
        difficulty: form.difficulty,
        question_count: Number(form.question_count),
      });

      const created = res.data;
      setQuizzes((prev) => [created, ...prev]);
      setActiveQuiz(created);
      setSelectedAnswers({});
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setApiError(err.message || 'Unable to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectOption = (questionId, letter) => {
    if (activeQuiz?.completed_at) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [String(questionId)]: letter,
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;

    const total = activeQuiz.questions?.length || 0;
    const answeredCount = Object.keys(selectedAnswers).length;
    if (answeredCount < total) {
      setApiError(`Please answer all ${total} questions before submitting (${answeredCount}/${total} answered).`);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      const res = await aiService.submitQuiz(activeQuiz.id, selectedAnswers);
      const graded = res.data;
      setActiveQuiz(graded);
      setQuizzes((prev) => prev.map((q) => (q.id === graded.id ? graded : q)));
    } catch (err) {
      setApiError(err.message || 'Unable to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuiz = async (quizId, event) => {
    event.stopPropagation();
    setApiError('');
    try {
      await aiService.deleteQuiz(quizId);
      setQuizzes((prev) => {
        const remaining = prev.filter((q) => q.id !== quizId);
        if (activeQuiz?.id === quizId) {
          const next = remaining[0] ?? null;
          setActiveQuiz(next);
          setSelectedAnswers(next?.user_answers || {});
        }
        return remaining;
      });
    } catch (err) {
      setApiError(err.message || 'Failed to delete quiz.');
    }
  };

  const completedQuizzes = quizzes.filter((q) => q.completed_at !== null);
  const averageScore =
    completedQuizzes.length > 0
      ? Math.round(
          completedQuizzes.reduce((sum, q) => sum + (Number(q.percentage) || 0), 0) /
            completedQuizzes.length
        )
      : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Quiz Generator Form */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="AI Quiz Generator"
            description="Generate multiple-choice quizzes from any study topic and track your scores."
            action={
              averageScore !== null && (
                <StatusBadge tone="indigo">
                  <Award className="h-3 w-3" />
                  Avg Score: {averageScore}%
                </StatusBadge>
              )
            }
          />
          <CardContent>
            {apiError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {apiError}
              </div>
            )}

            <form onSubmit={handleGenerate} className="space-y-4" noValidate>
              <FormField
                id="quiz_topic"
                name="topic"
                label="Study Topic"
                placeholder="e.g., Binary Search Trees, SQL Joins, Newton's Laws"
                value={form.topic}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, topic: e.target.value }));
                  if (errors.topic) setErrors({});
                }}
                error={errors.topic}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="quiz_subject"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Subject (optional)
                  </label>
                  <select
                    id="quiz_subject"
                    value={form.subject_id}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, subject_id: e.target.value }))
                    }
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">General Topic</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject_code} — {s.subject_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quiz_difficulty"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Difficulty
                  </label>
                  <select
                    id="quiz_difficulty"
                    value={form.difficulty}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, difficulty: e.target.value }))
                    }
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quiz_count"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Questions
                  </label>
                  <select
                    id="quiz_count"
                    value={form.question_count}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, question_count: e.target.value }))
                    }
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {QUESTION_COUNTS.map((c) => (
                      <option key={c} value={c}>
                        {c} questions
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={generating}>
                  {!generating && <Sparkles className="h-4 w-4" />}
                  {generating ? 'Generating Quiz...' : 'Generate MCQ Quiz'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Past Quizzes & Score History */}
        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader
            title="Quiz History & Scores"
            description="Your generated and completed quizzes."
            action={<StatusBadge tone="neutral">{quizzes.length} total</StatusBadge>}
          />
          <CardContent className="flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                Loading quizzes...
              </div>
            ) : quizzes.length === 0 ? (
              <EmptyState
                icon={HelpCircle}
                title="No quizzes yet"
                description="Generate a topic-based quiz to test your knowledge and track scores."
              />
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {quizzes.map((quiz) => {
                  const isActive = activeQuiz?.id === quiz.id;
                  const completed = quiz.completed_at !== null;
                  return (
                    <div
                      key={quiz.id}
                      onClick={() => {
                        setActiveQuiz(quiz);
                        setSelectedAnswers(quiz.user_answers || {});
                        setApiError('');
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setActiveQuiz(quiz);
                          setSelectedAnswers(quiz.user_answers || {});
                        }
                      }}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-indigo-300 bg-indigo-50/50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {quiz.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span>{quiz.difficulty}</span>
                          <span>• {quiz.question_count} Qs</span>
                          {completed ? (
                            <StatusBadge tone={quiz.percentage >= 70 ? 'success' : 'warning'}>
                              Score: {quiz.score}/{quiz.question_count} ({quiz.percentage}%)
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="neutral">Not submitted</StatusBadge>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteQuiz(quiz.id, e)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        aria-label={`Delete ${quiz.title}`}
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

      {/* Active Quiz Runner / Graded Review */}
      {activeQuiz && (
        <Card>
          <CardHeader
            title={activeQuiz.title}
            description={`Topic: ${activeQuiz.topic} • Difficulty: ${activeQuiz.difficulty}`}
            action={
              activeQuiz.completed_at ? (
                <StatusBadge tone={activeQuiz.percentage >= 70 ? 'success' : 'warning'}>
                  Final Score: {activeQuiz.score}/{activeQuiz.question_count} (
                  {activeQuiz.percentage}%)
                </StatusBadge>
              ) : (
                <StatusBadge tone="indigo">
                  {Object.keys(selectedAnswers).length}/{activeQuiz.question_count} answered
                </StatusBadge>
              )
            }
          />
          <CardContent className="space-y-6">
            {(activeQuiz.questions || []).map((q, index) => {
              const qKey = String(q.id);
              const chosen = selectedAnswers[qKey] || activeQuiz.user_answers?.[qKey];
              const isCompleted = activeQuiz.completed_at !== null;
              const isCorrect = isCompleted && chosen === q.correct_option;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {index + 1}. {q.question}
                    </p>
                    {isCompleted &&
                      (isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                      ))}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {Object.entries(q.options || {}).map(([letter, text]) => {
                      const isChosen = chosen === letter;
                      const isAnswer = isCompleted && q.correct_option === letter;

                      let btnStyle =
                        'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                      if (isCompleted) {
                        if (isAnswer) {
                          btnStyle =
                            'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium';
                        } else if (isChosen && !isAnswer) {
                          btnStyle = 'border-rose-300 bg-rose-50 text-rose-900';
                        }
                      } else if (isChosen) {
                        btnStyle =
                          'border-indigo-500 bg-indigo-50 text-indigo-900 font-medium ring-1 ring-indigo-500/30';
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={isCompleted}
                          onClick={() => handleSelectOption(q.id, letter)}
                          className={`flex items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition-colors ${btnStyle} ${
                            isCompleted ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span className="font-bold">{letter}.</span>
                          <span>{text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isCompleted && q.explanation && (
                    <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="font-semibold text-indigo-700">
                        Explanation (Answer: {q.correct_option}):{' '}
                      </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}

            {!activeQuiz.completed_at && (
              <div className="flex justify-end border-t border-slate-100 pt-4">
                <Button loading={submitting} onClick={handleSubmitQuiz}>
                  Submit Quiz & View Explanations
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

