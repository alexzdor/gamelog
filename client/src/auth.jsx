import { createContext, useContext, useEffect, useState } from 'react';
import { api, setToken, hasToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasToken());

  useEffect(() => {
    if (!hasToken()) return;
    api.get('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const finish = (d) => { setToken(d.token); setUser(d.user); };
  const value = {
    user, loading, setUser,
    login: async (identifier, password) => finish(await api.post('/auth/login', { identifier, password })),
    register: async (nick, email, password) => finish(await api.post('/auth/register', { nick, email, password })),
    logout: () => { setToken(null); setUser(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
