import { createRoute, redirect } from '@tanstack/react-router';
import { tripIdRoute } from './trips.$tripId';

export const tripIdIndexRoute = createRoute({
  getParentRoute: () => tripIdRoute,
  path: '/',
  beforeLoad: ({ params }) => {
    throw redirect({
      to: '/trips/$tripId/planning',
      params: { tripId: params.tripId },
    });
  },
});
