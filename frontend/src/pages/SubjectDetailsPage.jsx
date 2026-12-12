import {
  ArrowLeft,
  CheckSquare,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DeleteSubjectModal } from '../components/subjects/DeleteSubjectModal';
import { SubjectFormModal } from '../components/subjects/SubjectFormModal';
import { DeleteTaskModal } from '../components/tasks/DeleteTaskModal';
import {
  DueDateIndicator,
  PriorityBadge,
  TaskStatusSelect,
} from '../components/tasks/TaskBadges';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';
import subjectService from '../services/subjectService';
import taskService from '../services/taskService';

export function SubjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [taskModalState, setTaskModalState] = useState({ open: false, task: null });
  const [deletingTask, setDeletingTask] = useState(null);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const reloadSubject = useCallback(() => {
    return subjectService
      .getSubject(id)
      .then((res) => {
        setSubject(res.data);
        setError('');
      })
      .catch((err) => {
        setError(err.message || 'Unable to load subject details.');
      });
  }, [id]);

  useEffect(() => {
    let active = true;

    subjectService
      .getSubject(id)
      .then((res) => {
        if (active) {
          setSubject(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load subject details.');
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
  }, [id]);

  const handleUpdate = async (payload) => {
    const res = await subjectService.updateSubject(subject.id, payload);
    setSubject((prev) => ({
      ...res.data,
      tasks: prev?.tasks ?? [],
    }));
  };

  const handleDelete = async () => {
    await subjectService.deleteSubject(subject.id);
    navigate('/subjects', { replace: true });
  };

  const handleSaveTask = async (payload) => {
    if (taskModalState.task) {
      await taskService.updateTask(taskModalState.task.id, payload);
    } else {
      await taskService.createTask(payload);
    }
    await reloadSubject();
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    setUpdatingTaskId(taskId);
    try {
      await taskService.updateTaskStatus(taskId, newStatus);
      await reloadSubject();
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleDeleteTask = async (task) => {
    await taskService.deleteTask(task.id);
    await reloadSubject();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
        <div className="flex items-center gap-2.5 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading subject details...</span>
        </div>
      </div>
    );
  }

  if (error || !subject) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="Subject unavailable"
        description={error || 'This subject could not be found or you do not have access to it.'}
        action={
          <Link to="/subjects">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Subjects
            </Button>
          </Link>
        }
      />
    );
  }

  const tasks = Array.isArray(subject.tasks) ? subject.tasks : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/subjects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Subjects
        </Link>
      </div>

      {/* Subject overview card */}
      <Card className="overflow-hidden">
        <div className="h-2 w-full" style={{ backgroundColor: subject.color || '#4f46e5' }} />
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  borderColor: `${subject.color || '#4f46e5'}33`,
                  backgroundColor: `${subject.color || '#4f46e5'}14`,
                  color: subject.color || '#4f46e5',
                }}
              >
                {subject.subject_code}
              </span>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                {subject.subject_name}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                {subject.description || 'No description added for this subject.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button variant="danger" size="sm" onClick={() => setDeleting(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>
              Total Tasks:{' '}
              <strong className="text-slate-800">{subject.tasks_count ?? tasks.length}</strong>
            </span>
            {subject.created_at && (
              <span>
                Created:{' '}
                <strong className="text-slate-700">
                  {new Date(subject.created_at).toLocaleDateString()}
                </strong>
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Subject-wise tasks */}
      <Card>
        <CardHeader
          title="Subject Tasks"
          description={`Tasks linked to ${subject.subject_code} (${subject.subject_name}) from MySQL.`}
          action={
            <div className="flex items-center gap-2">
              <StatusBadge tone="indigo">
                {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
              </StatusBadge>
              <Button
                size="sm"
                onClick={() => setTaskModalState({ open: true, task: null })}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            </div>
          }
        />
        <CardContent>
          {tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks for this subject yet"
              description="Add a study task for this subject to track priorities and deadlines."
              action={
                <Button
                  size="sm"
                  onClick={() => setTaskModalState({ open: true, task: null })}
                >
                  <Plus className="h-4 w-4" />
                  Add Task
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      <DueDateIndicator
                        dueDate={task.due_date}
                        status={task.status}
                        isOverdue={task.is_overdue}
                      />
                    </div>
                    <p
                      className={`text-sm font-medium ${
                        task.status === 'Completed'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-slate-500">{task.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <TaskStatusSelect
                      value={task.status}
                      updating={updatingTaskId === task.id}
                      onChange={(newStatus) => handleTaskStatusChange(task.id, newStatus)}
                    />
                    <button
                      type="button"
                      onClick={() => setTaskModalState({ open: true, task })}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      aria-label={`Edit ${task.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {editing && (
        <SubjectFormModal
          initialSubject={subject}
          onClose={() => setEditing(false)}
          onSubmit={handleUpdate}
        />
      )}

      {deleting && (
        <DeleteSubjectModal
          subject={subject}
          onClose={() => setDeleting(false)}
          onConfirm={handleDelete}
        />
      )}

      {taskModalState.open && (
        <TaskFormModal
          subjects={[subject]}
          defaultSubjectId={subject.id}
          initialTask={taskModalState.task}
          onClose={() => setTaskModalState({ open: false, task: null })}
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
