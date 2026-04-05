import React from 'react';
import { createRoute } from '@tanstack/react-router';
import { tripIdRoute } from './trips.$tripId';
import { DayMap } from '../components/DayMap';
import { useTripContext } from '../context/TripContext';
import { format } from 'date-fns';

export const overviewRoute = createRoute({
  getParentRoute: () => tripIdRoute,
  path: 'overview',
  component: OverviewView,
});

function OverviewView() {
  const { days, currentTime } = useTripContext();
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
          <p className="text-zinc-400 text-sm mb-1">Total Days</p>
          <p className="text-3xl font-bold">{days.length}</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
          <p className="text-zinc-400 text-sm mb-1">Total Activities</p>
          <p className="text-3xl font-bold">
            {days.reduce((acc, d) => acc + d.items.length, 0)}
          </p>
        </div>
        <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
          <p className="text-zinc-400 text-sm mb-1">Current Time</p>
          <p className="text-3xl font-bold font-mono">
            {format(currentTime, 'HH:mm')}
          </p>
        </div>
      </div>

      <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden h-[80vh]">
        <DayMap items={days.flatMap((d) => d.items)} />
      </div>
    </div>
  );
}
