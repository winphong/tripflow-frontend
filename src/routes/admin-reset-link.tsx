import React from 'react';
import { createRoute, redirect } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { AdminResetLinkScreen } from '../components/AdminResetLinkScreen';
import type { User } from '../types';

export const adminResetLinkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/reset-link',
  beforeLoad: () => {
    const token = localStorage.getItem('tripflow_token');
    if (!token) throw redirect({ to: '/login' });
    try {
      const user = JSON.parse(
        localStorage.getItem('tripflow_user') ?? 'null',
      ) as User | null;
      if (!user?.isAdmin) throw redirect({ to: '/trips' });
    } catch {
      throw redirect({ to: '/login' });
    }
  },
  component: AdminResetLinkPage,
});

function AdminResetLinkPage() {
  return <AdminResetLinkScreen />;
}
