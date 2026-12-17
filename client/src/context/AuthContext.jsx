import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { setUnauthorizedHandler, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True until we know whether a stored token is still valid.
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));
  // Set when the session check fails for a reason other than an invalid token (e.g. API down).
  const [sessionError, setSessionError] = useState('');

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const checkSession = useCallback(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(({ user }) => {
        setUser(user);
        setSessionError('');
      })
      .catch((err) => {
        // Only a 401 means the token is bad. A network/server error must not log the user out.
        if (err.status === 401) logout();
        else setSessionError(err.message);
      })
      .finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    checkSession();
  }, [logout, checkSession]);

  const retrySession = useCallback(() => {
    setLoading(true);
    checkSession();
  }, [checkSession]);

  const handleAuth = useCallback(({ user, token }) => {
    tokenStore.set(token);
    setUser(user);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      retrySession,
      login: async (credentials) => handleAuth(await authApi.login(credentials)),
      register: async (data) => handleAuth(await authApi.register(data)),
      logout,
    }),
    [user, loading, sessionError, retrySession, handleAuth, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
