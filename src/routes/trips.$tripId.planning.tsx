import React from 'react';
import { createRoute } from '@tanstack/react-router';
import { tripIdRoute } from './trips.$tripId';
import {
  DndContext,
  DragOverlay,
} from '@dnd-kit/core';
import { CalendarDays } from 'lucide-react';
import { KanbanColumn } from '../components/KanbanColumn';
import { useTripContext } from '../context/TripContext';

export const planningRoute = createRoute({
  getParentRoute: () => tripIdRoute,
  path: 'planning',
  component: PlanningView,
});

function PlanningView() {
  const {
    days,
    daysLoading,
    sensors,
    collisionDetection,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    moveItem,
    activeId,
    activeItem,
    canEdit,
    setEditingItem,
    setShowTripSetup,
  } = useTripContext();

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      {daysLoading && (
        <div className="flex flex-col md:flex-row gap-6 pb-8">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-full md:w-80 bg-zinc-900/50 rounded-2xl p-4 border border-white/5 space-y-3"
            >
              <div className="h-5 bg-white/5 rounded-lg w-24 animate-pulse" />
              <div className="h-3 bg-white/5 rounded w-32 animate-pulse" />
              <div className="mt-4 space-y-3">
                {[...Array(3)].map((_, j) => (
                  <div
                    key={j}
                    className="h-20 bg-white/5 rounded-xl animate-pulse"
                    style={{ animationDelay: `${j * 80}ms` }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {!daysLoading && days.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center">
            <CalendarDays size={28} className="text-zinc-600" />
          </div>
          <div>
            <p className="text-zinc-300 font-semibold mb-1">
              No days set up yet
            </p>
            <p className="text-zinc-600 text-sm">
              Choose a start and end date to generate your days
            </p>
          </div>
          <button
            onClick={() => setShowTripSetup(true)}
            className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer"
          >
            <CalendarDays size={16} />
            Set Up Trip Days
          </button>
        </div>
      )}
      <div className="flex flex-col md:flex-row gap-6 pb-8 md:min-h-full md:overflow-x-auto">
        {days.map((day, index) => (
          <KanbanColumn
            key={day.id}
            day={day}
            onAddItem={(dayId) => setEditingItem({ dayId, item: {} })}
            onEditItem={(item) => setEditingItem({ dayId: day.id, item })}
            onMoveItem={moveItem}
            isFirstDay={index === 0}
            isLastDay={index === days.length - 1}
            canEdit={canEdit}
          />
        ))}
      </div>

      <DragOverlay>
        {activeId && activeItem ? (
          <div className="w-72 bg-zinc-800 border border-emerald-500/50 p-4 rounded-xl shadow-2xl opacity-90 rotate-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono text-emerald-400">
                {activeItem.time}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-zinc-700 text-zinc-300">
                {activeItem.type}
              </span>
            </div>
            <h4 className="font-bold text-sm mb-1">{activeItem.activity}</h4>
            <p className="text-xs text-zinc-400 truncate">{activeItem.location}</p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
