import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { getCurrentUser, logout as logoutApi, getLoginUrl } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (sessionId?: string) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await getCurrentUser();
      setUser(response.user);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      try {
        await refreshUser();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Handle auth callback success
    const url = new URL(window.location.href);
    const authStatus = url.searchParams.get('auth');
    if (authStatus === 'success') {
      // Remove query params and refresh user
      url.searchParams.delete('auth');
      window.history.replaceState({}, '', url.pathname + url.hash);
      refreshUser();
    } else if (authStatus === 'error') {
      const errorMessage = url.searchParams.get('error_message');
      console.error('Auth error:', errorMessage);
      // Remove query params
      url.searchParams.delete('auth');
      url.searchParams.delete('error_message');
      window.history.replaceState({}, '', url.pathname + url.hash);
    }
  }, [refreshUser]);

  const login = useCallback((sessionId?: string) => {
    const currentPath = window.location.pathname + window.location.hash;
    window.location.href = getLoginUrl(sessionId, currentPath);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
      throw error;
    }
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
