import React from 'react';
import { createRoute, redirect, Outlet } from '@tanstack/react-router';
import { rootRoute } from './__root';

export const tripsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/trips',
  beforeLoad: () => {
    if (!localStorage.getItem('tripflow_token')) {
      throw redirect({ to: '/login', replace: true });
    }
  },
  component: () => <Outlet />,
});
