import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getMeApi, loginApi, logoutApi } from '../api/auth.js';
import {
  ApiError,
  configureApiClient,
  formatApiErrorMessage,
  formatSessionExpiredMessage,
  shouldHandleUnauthorized,
} from '../api/client.js';

const TOKEN_STORAGE_KEY = 'gradstudio.auth.token';
const USER_STORAGE_KEY = 'gradstudio.auth.user';
const SESSION_VERIFY_ERROR_MESSAGE = 'Không thể kết nối máy chủ để xác minh phiên đăng nhập.';

export const AuthContext = createContext(null);

function readStoredToken() {
  const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
  return trimmed;
}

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
  const [token, setToken] = useState(() => readStoredToken());
  const tokenRef = useRef(token);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(readStoredToken()));
  const [sessionError, setSessionError] = useState(null);
  const [authNotice, setAuthNotice] = useState(null);
  const [suppressReturnFrom, setSuppressReturnFrom] = useState(false);
  const verifyRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const isLoggingOutRef = useRef(false);
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    if (location.pathname === '/login' && suppressReturnFrom) {
      setSuppressReturnFrom(false);
    }
  }, [location.pathname, suppressReturnFrom]);

  useEffect(() => {
    const previousPath = prevPathnameRef.current;
    prevPathnameRef.current = location.pathname;
    if (previousPath === '/login' && location.pathname !== '/login') {
      setAuthNotice(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const clearSession = useCallback((options = false) => {
    const {
      redirectToLogin = typeof options === 'boolean' ? options : false,
      preserveFrom = typeof options === 'boolean' ? options : true,
      notice,
    } = typeof options === 'object' && options !== null ? options : {};

    verifyRequestIdRef.current += 1;
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setSessionError(null);
    setIsLoading(false);
    if (notice !== undefined) {
      setAuthNotice(notice || null);
    }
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

  const handleUnauthorized = useCallback(
    (apiError, meta = {}) => {
      if (isLoggingOutRef.current) return;
      if (!shouldHandleUnauthorized(tokenRef.current, meta?.requestToken)) return;
      const notice = formatSessionExpiredMessage(apiError);
      const currentPathname = window.location.pathname;
      clearSession({
        redirectToLogin: currentPathname !== '/login',
        preserveFrom: currentPathname !== '/' && currentPathname !== '/login',
        notice,
      });
    },
    [clearSession],
  );

  const verifySession = useCallback(async () => {
    const storedToken = readStoredToken();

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
        const currentPathname = window.location.pathname;
        clearSession({
          redirectToLogin: currentPathname !== '/login',
          preserveFrom: currentPathname !== '/' && currentPathname !== '/login',
          notice: formatSessionExpiredMessage(error),
        });
        return;
      }
      setUser(null);
      setSessionError(formatApiErrorMessage(error, SESSION_VERIFY_ERROR_MESSAGE));
    } finally {
      if (isMountedRef.current && verifyRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, [clearSession]);

  useLayoutEffect(() => {
    configureApiClient({
      getToken: () => tokenRef.current,
      onUnauthorized: handleUnauthorized,
    });
  }, [handleUnauthorized]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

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
    setAuthNotice(null);
    setIsLoading(false);
    return response;
  }, []);

  const logout = useCallback(async () => {
    isLoggingOutRef.current = true;
    try {
      if (tokenRef.current) await logoutApi({ skipUnauthorizedHandler: true });
    } catch {
      // Best-effort server logout: local session cleanup must always proceed.
    } finally {
      isLoggingOutRef.current = false;
      clearSession({ redirectToLogin: true, preserveFrom: false, notice: null });
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      role: user?.role || null,
      isLoading,
      sessionError,
      authNotice,
      suppressReturnFrom,
      isAuthenticated: Boolean(user && token),
      login,
      logout,
      clearSession,
      clearAuthNotice,
      retrySession: verifySession,
    }),
    [
      authNotice,
      clearAuthNotice,
      clearSession,
      isLoading,
      login,
      logout,
      sessionError,
      suppressReturnFrom,
      token,
      user,
      verifySession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
