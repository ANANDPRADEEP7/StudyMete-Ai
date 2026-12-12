import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import notificationService from '../services/notificationService';
import { NotificationContext } from './notificationContextInstance';

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const refreshNotifications = useCallback(
    (filters = {}) => {
      if (!isAuthenticated) {
        return Promise.resolve();
      }

      setError('');
      return notificationService
        .getNotifications(filters)
        .then((res) => {
          setNotifications(Array.isArray(res.data) ? res.data : []);
          setUnreadCount(res.meta?.unread_count ?? 0);
        })
        .catch((err) => {
          setError(err.message || 'Unable to load notifications.');
        })
        .finally(() => {
          setLoading(false);
        });
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;

    notificationService
      .getNotifications()
      .then((res) => {
        if (active) {
          setNotifications(Array.isArray(res.data) ? res.data : []);
          setUnreadCount(res.meta?.unread_count ?? 0);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load notifications.');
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
  }, [isAuthenticated]);

  const syncReminders = useCallback(async () => {
    setSyncing(true);
    setError('');
    try {
      await notificationService.syncNotifications();
      await refreshNotifications();
    } catch (err) {
      setError(err.message || 'Unable to sync notifications.');
    } finally {
      setSyncing(false);
    }
  }, [refreshNotifications]);

  const markAsRead = useCallback(async (id) => {
    const res = await notificationService.markAsRead(id);
    setNotifications((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, ...res.data, is_read: true } : item
      );
      setUnreadCount(next.filter((item) => !item.is_read).length);
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(async () => {
    await notificationService.markAllAsRead();
    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    setUnreadCount(0);
  }, []);

  const deleteNotification = useCallback(async (id) => {
    await notificationService.deleteNotification(id);
    setNotifications((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && !target.is_read) {
        setUnreadCount((count) => Math.max(0, count - 1));
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const value = {
    notifications: isAuthenticated ? notifications : [],
    unreadCount: isAuthenticated ? unreadCount : 0,
    loading,
    syncing,
    error,
    refreshNotifications,
    syncReminders,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

