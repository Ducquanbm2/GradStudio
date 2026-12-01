import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMeApi, loginApi, logoutApi } from '../api/auth.js';
import { configureApiClient } from '../api/client.js';

const TOKEN_STORAGE_KEY = 'gradstudio.auth.token';
const USER_STORAGE_KEY = 'gradstudio.auth.user';

export const AuthContext = createContext(null);

function getCurrentLocation(location) {
  return {
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
  };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback((redirectToLogin = false) => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);

    const currentLocation = {
      pathname: window.location.pathname,
      search: window.location.search,
      hash: window.location.hash,
    };

    if (redirectToLogin && currentLocation.pathname !== '/login') {
      navigate('/login', {
        replace: true,
        state: { from: getCurrentLocation(currentLocation) },
      });
    }
  }, [navigate]);

  useEffect(() => {
    configureApiClient({
      getToken: () => token,
      onUnauthorized: () => clearSession(true),
    });
  }, [clearSession, token]);

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      setIsLoading(false);
      return () => { active = false; };
    }

    getMeApi()
      .then(({ user: currentUser }) => {
        if (!active) return;
        setToken(storedToken);
        setUser(currentUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      })
      .catch(() => {
        if (active) clearSession(false);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const response = await loginApi(credentials);
    const nextToken = response.token;
    const nextUser = response.user;

    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token) await logoutApi();
    } finally {
      clearSession(true);
    }
  }, [clearSession, token]);

  const value = useMemo(() => ({
    user,
    token,
    role: user?.role || null,
    isLoading,
    isAuthenticated: Boolean(user && token),
    login,
    logout,
    clearSession,
  }), [clearSession, isLoading, login, logout, token, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
