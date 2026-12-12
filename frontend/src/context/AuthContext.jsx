import { useCallback, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from '../services/apiClient';
import authService from '../services/authService';
import { clearAuthToken, getAuthToken, setAuthToken } from '../services/authStorage';
import { AuthContext } from './authContextInstance';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getAuthToken());
  const [initializing, setInitializing] = useState(() => Boolean(getAuthToken()));

  const clearSession = useCallback(() => {
    clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const storedToken = getAuthToken();

    if (!storedToken) {
      return;
    }

    authService
      .getCurrentUser()
      .then((res) => {
        if (active) {
          setUser(res.data);
          setToken(storedToken);
        }
      })
      .catch(() => {
        if (active) {
          clearSession();
        }
      })
      .finally(() => {
        if (active) {
          setInitializing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const applyAuthSession = useCallback((authData) => {
    setAuthToken(authData.token);
    setToken(authData.token);
    setUser(authData.user);
    return authData.user;
  }, []);

  const login = useCallback(
    async (credentials) => {
      const res = await authService.login(credentials);
      return applyAuthSession(res.data);
    },
    [applyAuthSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authService.register(payload);
      return applyAuthSession(res.data);
    },
    [applyAuthSession]
  );

  const logout = useCallback(async () => {
    try {
      if (getAuthToken()) {
        await authService.logout();
      }
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback(async (payload) => {
    const res = await authService.updateProfile(payload);
    setUser(res.data);
    return res;
  }, []);

  const updatePassword = useCallback(async (payload) => {
    return authService.updatePassword(payload);
  }, []);

  const value = {
    user,
    token,
    initializing,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
