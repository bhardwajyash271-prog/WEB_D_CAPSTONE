import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    if (!token) return setLoading(false);
    api('/auth/me', { token })
      .then((d) => setUser(d.user))
      .catch(() => logout())
      .finally(() => setLoading(false));
    // eslint-disable-next-line
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const login = async (email, password) => saveSession(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (form) => saveSession(await api('/auth/register', { method: 'POST', body: form }));
  // Authenticated API call
  const call = useCallback((path, opts = {}) => api(path, { ...opts, token }), [token]);

  return <AuthContext.Provider value={{ user, token, loading, login, register, logout, call }}>{children}</AuthContext.Provider>;
}
