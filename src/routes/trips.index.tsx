import React from 'react';
import { createRoute, useNavigate } from '@tanstack/react-router';
import { tripsRoute } from './trips';
import { TripSelectionScreen } from '../components/TripSelectionScreen';
import { useAuth } from '../context/AuthContext';
import * as api from '../api';
import type { Trip } from '../types';

export const tripsIndexRoute = createRoute({
  getParentRoute: () => tripsRoute,
  path: '/',
  loader: async () => {
    const trips = await api.fetchTrips();
    return { trips };
  },
  component: TripsPage,
});

function TripsPage() {
  const navigate = useNavigate();
  const { currentUser, handleLogout } = useAuth();
  const { trips } = tripsIndexRoute.useLoaderData();

  const handleSelectTrip = (trip: Trip) => {
    navigate({ to: '/trips/$tripId/planning', params: { tripId: trip.id } });
  };

  const handleTripCreated = (trip: Trip) => {
    navigate({ to: '/trips/$tripId/planning', params: { tripId: trip.id } });
  };

  const handleTripsRefresh = () => {
    // Reloads the current route's loader
    navigate({ to: '/trips', replace: true });
  };

  return (
    <TripSelectionScreen
      user={currentUser!}
      trips={trips}
      onSelectTrip={handleSelectTrip}
      onTripCreated={handleTripCreated}
      onTripsRefresh={handleTripsRefresh}
      onLogout={handleLogout}
    />
  );
}
