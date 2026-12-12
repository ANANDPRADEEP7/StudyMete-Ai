import {
  ArrowRight,
  BellOff,
  Check,
  CheckCheck,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getNotificationMeta,
  NOTIFICATION_TYPES,
} from '../components/notifications/notificationMeta';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useNotifications } from '../hooks/useNotifications';

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    syncing,
    error,
    syncReminders,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [readFilter, setReadFilter] = useState('all'); // 'all' | 'unread'
  const [typeFilter, setTypeFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState('');

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (readFilter === 'unread' && item.is_read) return false;
      if (typeFilter && item.type !== typeFilter) return false;
      return true;
    });
  }, [notifications, readFilter, typeFilter]);

  const handleMarkOne = async (id) => {
    setBusyId(id);
    setActionError('');
    try {
      await markAsRead(id);
    } catch (err) {
      setActionError(err.message || 'Unable to mark notification as read.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOne = async (id) => {
    setBusyId(id);
    setActionError('');
    try {
      await deleteNotification(id);
    } catch (err) {
      setActionError(err.message || 'Unable to delete notification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    setActionError('');
    try {
      await markAllAsRead();
    } catch (err) {
      setActionError(err.message || 'Unable to mark all notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReadFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                readFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setReadFilter('unread')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                readFilter === 'unread'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Unread ({unreadCount})
            </button>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter notifications by type"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Reminder Types</option>
              {NOTIFICATION_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={syncing}
              onClick={syncReminders}
            >
              {!syncing && <RefreshCw className="h-3.5 w-3.5" />}
              Check Reminders
            </Button>

            <Button
              size="sm"
              disabled={unreadCount === 0}
              loading={markingAll}
              onClick={handleMarkAll}
            >
              {!markingAll && <CheckCheck className="h-3.5 w-3.5" />}
              Mark All as Read
            </Button>
          </div>
        </CardContent>
      </Card>

      {(error || actionError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {actionError || error}
        </div>
      )}

      {/* Notification List */}
      {filteredNotifications.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title={
            readFilter === 'unread'
              ? 'No unread notifications'
              : 'No notifications yet'
          }
          description={
            readFilter === 'unread'
              ? 'All your reminders have been read.'
              : 'Reminders for upcoming deadlines, overdue tasks, study sessions, and exams will appear here.'
          }
          action={
            <Button variant="secondary" size="sm" loading={syncing} onClick={syncReminders}>
              <RefreshCw className="h-3.5 w-3.5" />
              Check Reminders Now
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((item) => {
            const meta = getNotificationMeta(item.type);
            const Icon = meta.icon;
            const isBusy = busyId === item.id;

            return (
              <Card
                key={item.id}
                className={
                  item.is_read
                    ? 'bg-white'
                    : 'border-indigo-200 bg-indigo-50/25 shadow-xs'
                }
              >
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 shadow-xs">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.is_read && (
                          <span
                            className="h-2 w-2 rounded-full bg-indigo-600"
                            title="Unread"
                          />
                        )}
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                        {item.reminder_date && (
                          <span className="text-[11px] text-slate-400">
                            {item.reminder_date}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        {item.message}
                      </p>

                      {item.action_url && (
                        <div className="pt-1">
                          <Link
                            to={item.action_url}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                          >
                            Go to section <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!item.is_read && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleMarkOne(item.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Read
                      </Button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteOne(item.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
                      aria-label={`Delete ${item.title}`}
                      title="Delete notification"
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
    </div>
  );
}

