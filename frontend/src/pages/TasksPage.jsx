import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Clock,
  ListTodo,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DeleteTaskModal } from '../components/tasks/DeleteTaskModal';
import {
  DueDateIndicator,
  PriorityBadge,
  TaskStatusSelect,
} from '../components/tasks/TaskBadges';
import { TASK_PRIORITIES, TASK_STATUSES } from '../components/tasks/taskConstants';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatCard } from '../components/ui/StatCard';
import subjectService from '../services/subjectService';
import taskService from '../services/taskService';

const INITIAL_SUMMARY = {
  total: 0,
  pending: 0,
  in_progress: 0,
  completed: 0,
  overdue: 0,
};

export function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState(INITIAL_SUMMARY);
  const [subjects, setSubjects] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dueFilter, setDueFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const [formModalState, setFormModalState] = useState({ open: false, task: null });
  const [deletingTask, setDeletingTask] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    subjectService
      .getSubjects()
      .then((res) => {
        if (active) {
          setSubjects(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        // Task list handles API errors directly
      });

    return () => {
      active = false;
    };
  }, []);

  const currentFilters = useCallback(
    () => ({
      search: debouncedSearch,
      subject_id: subjectFilter,
      status: statusFilter,
      priority: priorityFilter,
      due: dueFilter,
    }),
    [debouncedSearch, subjectFilter, statusFilter, priorityFilter, dueFilter]
  );

  const reloadTasks = useCallback(
    (showSpinner = true) => {
      if (showSpinner) {
        setLoading(true);
      }
      setError('');

      return taskService
        .getTasks(currentFilters())
        .then((res) => {
          setTasks(Array.isArray(res.data) ? res.data : []);
          if (res.meta?.summary) {
            setSummary(res.meta.summary);
          }
        })
        .catch((err) => {
          setError(err.message || 'Unable to load study tasks.');
        })
        .finally(() => {
          setLoading(false);
        });
    },
    [currentFilters]
  );

  useEffect(() => {
    let active = true;

    taskService
      .getTasks({
        search: debouncedSearch,
        subject_id: subjectFilter,
        status: statusFilter,
        priority: priorityFilter,
        due: dueFilter,
      })
      .then((res) => {
        if (active) {
          setTasks(Array.isArray(res.data) ? res.data : []);
          if (res.meta?.summary) {
            setSummary(res.meta.summary);
          }
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load study tasks.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, subjectFilter, statusFilter, priorityFilter, dueFilter]);

  const hasActiveFilters = Boolean(
    debouncedSearch || subjectFilter || statusFilter || priorityFilter || dueFilter
  );

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSubjectFilter('');
    setStatusFilter('');
    setPriorityFilter('');
    setDueFilter('');
  };

  const handleSaveTask = async (payload) => {
    if (formModalState.task) {
      await taskService.updateTask(formModalState.task.id, payload);
    } else {
      await taskService.createTask(payload);
    }
    await reloadTasks(false);
  };

  const handleStatusChange = async (taskId, newStatus) => {
    setUpdatingTaskId(taskId);
    setError('');
    try {
      await taskService.updateTaskStatus(taskId, newStatus);
      await reloadTasks(false);
    } catch (err) {
      setError(err.message || 'Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleDeleteTask = async (task) => {
    await taskService.deleteTask(task.id);
    await reloadTasks(false);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total Tasks" value={summary.total} icon={ListTodo} />
        <StatCard label="Pending" value={summary.pending} icon={Clock} />
        <StatCard label="In Progress" value={summary.in_progress} icon={CheckSquare} />
        <StatCard label="Completed" value={summary.completed} icon={CheckCircle2} />
        <StatCard label="Overdue" value={summary.overdue} icon={AlertCircle} />
      </section>

      {/* Search, Filters & Add Task */}
      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search tasks by title or notes..."
                aria-label="Search tasks"
                className="block w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear Filters
                </Button>
              )}
              <Button onClick={() => setFormModalState({ open: true, task: null })}>
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_code} — {subject.subject_name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Statuses</option>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Priorities</option>
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority} Priority
                </option>
              ))}
            </select>

            <select
              value={dueFilter}
              onChange={(e) => setDueFilter(e.target.value)}
              aria-label="Filter by due date"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Due Dates</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due Today</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={() => reloadTasks()}>
            Retry
          </Button>
        </div>
      )}

      {/* Task List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <div className="flex items-center gap-2.5 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span>Loading tasks...</span>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={hasActiveFilters ? 'No tasks match your filters' : 'No study tasks yet'}
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search query and filters.'
              : 'Create your first study task to track deadlines, priorities, and progress.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => setFormModalState({ open: true, task: null })}
              >
                <Plus className="h-4 w-4" />
                Add Your First Task
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const isCompleted = task.status === 'Completed';
            const subjectColor = task.subject?.color || '#4f46e5';

            return (
              <Card
                key={task.id}
                className="transition-shadow hover:shadow-sm"
              >
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {task.subject && (
                        <Link
                          to={`/subjects/${task.subject.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold hover:opacity-80"
                          style={{
                            borderColor: `${subjectColor}33`,
                            backgroundColor: `${subjectColor}14`,
                            color: subjectColor,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: subjectColor }}
                          />
                          {task.subject.subject_code}
                        </Link>
                      )}

                      <PriorityBadge priority={task.priority} />

                      <DueDateIndicator
                        dueDate={task.due_date}
                        status={task.status}
                        isOverdue={task.is_overdue}
                      />
                    </div>

                    <div>
                      <h3
                        className={`text-sm font-semibold ${
                          isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </h3>
                      {task.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                          {task.description}
                        </p>
                      )}
                      {task.start_date && (
                        <p className="mt-1 text-[11px] text-slate-400">
                          Starts {task.start_date}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <TaskStatusSelect
                      value={task.status}
                      updating={updatingTaskId === task.id}
                      onChange={(newStatus) => handleStatusChange(task.id, newStatus)}
                    />

                    <button
                      type="button"
                      onClick={() => setFormModalState({ open: true, task })}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      aria-label={`Edit ${task.title}`}
                      title="Edit task"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label={`Delete ${task.title}`}
                      title="Delete task"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {formModalState.open && (
        <TaskFormModal
          subjects={subjects}
          initialTask={formModalState.task}
          onClose={() => setFormModalState({ open: false, task: null })}
          onSubmit={handleSaveTask}
        />
      )}

      {deletingTask && (
        <DeleteTaskModal
          task={deletingTask}
          onClose={() => setDeletingTask(null)}
          onConfirm={handleDeleteTask}
        />
      )}
    </div>
  );
}
