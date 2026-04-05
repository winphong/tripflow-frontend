import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { User } from '../types';

interface AuthContextValue {
  currentUser: User | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  isDark: boolean;
  setIsDark: React.Dispatch<React.SetStateAction<boolean>>;
  handleLoginSuccess: (user: User, token: string) => void;
  handleLogout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const json = localStorage.getItem('tripflow_user');
      return json ? (JSON.parse(json) as User) : null;
    } catch {
      return null;
    }
  });

  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('tripflow_theme') !== 'light',
  );

  useEffect(() => {
    document.documentElement.classList.toggle('light', !isDark);
    localStorage.setItem('tripflow_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const handleLoginSuccess = (user: User, token: string) => {
    localStorage.setItem('tripflow_token', token);
    localStorage.setItem('tripflow_user', JSON.stringify(user));
    setCurrentUser(user);
    navigate({ to: '/trips' });
  };

  const handleLogout = () => {
    localStorage.removeItem('tripflow_token');
    localStorage.removeItem('tripflow_user');
    setCurrentUser(null);
    navigate({ to: '/login' });
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        isDark,
        setIsDark,
        handleLoginSuccess,
        handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
