import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, getToken, setToken, clearToken, ApiResponse } from '@/lib/api';

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
  adminRole: 'SUPER_ADMIN' | 'FINANCE_ADMIN' | 'SUPPORT_ADMIN' | 'MODERATOR' | 'AI_REVIEWER' | null;
  avatarUrl?: string | null;
  accountStatus?: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (...roles: Array<AdminUser['adminRole'] | 'ADMIN'>) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<ApiResponse<{ user: AdminUser }>>('/admin/auth/me')
      .then((res) => {
        const u = res.data?.data?.user;
        if (u) setUser(u);
        else clearToken();
      })
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post<ApiResponse<{ token: string; user: AdminUser }>>('/admin/auth/login', {
      email,
      password,
    });
    const data = res.data?.data;
    if (!data) throw new Error('Invalid response');
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  const hasPermission = (...roles: Array<AdminUser['adminRole'] | 'ADMIN'>): boolean => {
    if (!user) return false;
    if (user.role === 'ADMIN' && roles.includes('ADMIN')) return true;
    if (user.adminRole && roles.includes(user.adminRole)) return true;
    return false;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

