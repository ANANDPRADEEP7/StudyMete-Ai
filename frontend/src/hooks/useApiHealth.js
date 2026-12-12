import { useApp } from './useApp';

export function useApiHealth() {
  const { apiState, refreshHealth } = useApp();

  return {
    ...apiState,
    isConnected: Boolean(apiState.health?.success && !apiState.error),
    refreshHealth,
  };
}

