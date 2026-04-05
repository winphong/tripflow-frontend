import React, { useEffect } from 'react';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import * as api from '../api';

export const rootRoute = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <AuthProvider>
      <Inner />
    </AuthProvider>
  );
}

// Registers the unauthorized handler inside the auth context
function Inner() {
  const { handleLogout } = useAuth();

  useEffect(() => {
    api.setUnauthorizedHandler(handleLogout);
  }, [handleLogout]);

  return <Outlet />;
}
