import React from 'react';
import { createRoute } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { LoginScreen } from '../components/LoginScreen';
import { useAuth } from '../context/AuthContext';

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
});

function LoginPage() {
  const { handleLoginSuccess } = useAuth();
  return <LoginScreen onSuccess={handleLoginSuccess} />;
}
