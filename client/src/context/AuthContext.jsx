import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getMeApi, loginApi, logoutApi } from '../api/auth.js';
import { ApiError, configureApiClient } from '../api/client.js';

const TOKEN_STORAGE_KEY = 'gradstudio.auth.token';
const USER_STORAGE_KEY = 'gradstudio.auth.user';
const SESSION_VERIFY_ERROR_MESSAGE = 'Không thể kết nối máy chủ để xác minh phiên đăng nhập.';

export const AuthContext = createContext(null);

function getCurrentLocation(location) {
  return {
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
  };
}

export function AuthProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const tokenRef = useRef(token);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [sessionError, setSessionError] = useState(null);
  const [suppressReturnFrom, setSuppressReturnFrom] = useState(false);
  const verifyRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    if (location.pathname === '/login' && suppressReturnFrom) {
      setSuppressReturnFrom(false);
    }
  }, [location.pathname, suppressReturnFrom]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearSession = useCallback((options = false) => {
    const {
      redirectToLogin = typeof options === 'boolean' ? options : false,
      preserveFrom = typeof options === 'boolean' ? options : true,
    } = typeof options === 'object' && options !== null ? options : {};

    verifyRequestIdRef.current += 1;
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setSessionError(null);
    setIsLoading(false);
    setSuppressReturnFrom(Boolean(redirectToLogin && !preserveFrom));
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);

    const currentLocation = {
      pathname: window.location.pathname,
      search: window.location.search,
      hash: window.location.hash,
    };

    if (redirectToLogin && (currentLocation.pathname !== '/login' || !preserveFrom)) {
      navigateRef.current('/login', {
        replace: true,
        state: preserveFrom ? { from: getCurrentLocation(currentLocation) } : null,
      });
    }
  }, []);

  const verifySession = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      tokenRef.current = null;
      setToken(null);
      setUser(null);
      setSessionError(null);
      setIsLoading(false);
      return;
    }

    const requestId = ++verifyRequestIdRef.current;
    tokenRef.current = storedToken;
    setToken(storedToken);
    setIsLoading(true);
    setSessionError(null);

    try {
      const { user: currentUser } = await getMeApi({ skipUnauthorizedHandler: true });
      if (!isMountedRef.current || verifyRequestIdRef.current !== requestId) return;
      setUser(currentUser);
      setSessionError(null);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
    } catch (error) {
      if (!isMountedRef.current || verifyRequestIdRef.current !== requestId) return;
      if (error instanceof ApiError && error.status === 401) {
        clearSession(false);
        return;
      }
      setUser(null);
      setSessionError(error instanceof ApiError ? error.message : SESSION_VERIFY_ERROR_MESSAGE);
    } finally {
      if (isMountedRef.current && verifyRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, [clearSession]);

  useEffect(() => {
    configureApiClient({
      getToken: () => tokenRef.current,
      onUnauthorized: () => clearSession({ redirectToLogin: true, preserveFrom: true }),
    });
    verifySession();
  }, [clearSession, verifySession]);

  const login = useCallback(async (credentials) => {
    const response = await loginApi(credentials);
    const nextToken = response.token;
    const nextUser = response.user;

    verifyRequestIdRef.current += 1;
    tokenRef.current = nextToken;
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setSessionError(null);
    setIsLoading(false);
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenRef.current) await logoutApi();
    } catch {
      // Best-effort server logout: local session cleanup must always proceed.
    } finally {
      clearSession({ redirectToLogin: true, preserveFrom: false });
    }
  }, [clearSession]);

  const value = useMemo(() => ({
    user,
    token,
    role: user?.role || null,
    isLoading,
    sessionError,
    suppressReturnFrom,
    isAuthenticated: Boolean(user && token),
    login,
    logout,
    clearSession,
    retrySession: verifySession,
  }), [clearSession, isLoading, login, logout, sessionError, suppressReturnFrom, token, user, verifySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
