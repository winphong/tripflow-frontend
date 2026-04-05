import React from 'react';
import { createRoute, redirect, useNavigate } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { ResetPasswordScreen } from '../components/ResetPasswordScreen';

export const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === 'string' ? search.token : '',
  }),
  beforeLoad: ({ search }) => {
    if (!search.token) throw redirect({ to: '/login' });
  },
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = resetPasswordRoute.useSearch();
  return (
    <ResetPasswordScreen
      token={token}
      onSuccess={() => navigate({ to: '/login' })}
    />
  );
}
