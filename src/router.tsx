import React from 'react';
import { createRouter } from '@tanstack/react-router';
import { rootRoute } from './routes/__root';
import { indexRoute } from './routes/index';
import { loginRoute } from './routes/login';
import { resetPasswordRoute } from './routes/reset-password';
import { adminResetLinkRoute } from './routes/admin-reset-link';
import { tripsRoute } from './routes/trips';
import { tripsIndexRoute } from './routes/trips.index';
import { tripIdRoute } from './routes/trips.$tripId';
import { tripIdIndexRoute } from './routes/trips.$tripId.index';
import { overviewRoute } from './routes/trips.$tripId.overview';
import { planningRoute } from './routes/trips.$tripId.planning';
import { itineraryRoute } from './routes/trips.$tripId.itinerary';

function PendingSpinner() {
  return (
    <div className="flex h-screen bg-zinc-950 items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
    </div>
  );
}

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  resetPasswordRoute,
  adminResetLinkRoute,
  tripsRoute.addChildren([
    tripsIndexRoute,
    tripIdRoute.addChildren([
      tripIdIndexRoute,
      overviewRoute,
      planningRoute,
      itineraryRoute,
    ]),
  ]),
]);

export const router = createRouter({
  routeTree,
  defaultPendingComponent: PendingSpinner,
  defaultPendingMs: 200,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
