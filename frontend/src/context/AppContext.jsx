import { useCallback, useEffect, useState } from 'react';
import systemService from '../services/systemService';
import { AppContext } from './appContextInstance';

export function AppProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [apiState, setApiState] = useState({
    loading: true,
    welcome: null,
    health: null,
    error: null,
    lastCheckedAt: null,
    latencyMs: null,
    checks: [],
  });

  const refreshHealth = useCallback(async () => {
    setApiState((prev) => ({ ...prev, loading: true, error: null }));
    const startedAt = performance.now();

    try {
      const [welcomeRes, healthRes] = await Promise.all([
        systemService.getWelcome(),
        systemService.getHealth(),
      ]);

      const latencyMs = Math.round(performance.now() - startedAt);
      const checkedAt = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setApiState((prev) => ({
        loading: false,
        welcome: welcomeRes,
        health: healthRes,
        error: null,
        lastCheckedAt: checkedAt,
        latencyMs,
        checks: [
          ...prev.checks.slice(-11),
          {
            time: checkedAt,
            latencyMs,
            status: healthRes?.data?.status === 'ok' ? 1 : 0,
          },
        ],
      }));
    } catch (err) {
      const latencyMs = Math.round(performance.now() - startedAt);
      const checkedAt = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setApiState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Unable to reach Laravel API.',
        lastCheckedAt: checkedAt,
        latencyMs,
      }));
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const value = {
    appName: import.meta.env.VITE_APP_NAME || 'StudyMate AI',
    sidebarOpen,
    setSidebarOpen,
    toggleMobileSidebar: () => setSidebarOpen((open) => !open),
    sidebarCollapsed,
    toggleSidebarCollapsed: () => setSidebarCollapsed((collapsed) => !collapsed),
    apiState,
    refreshHealth,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
