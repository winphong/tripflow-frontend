import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { format } from 'date-fns';
import { DayPlan, TripItem } from '../types';
import { SortableItem } from './SortableItem';

interface KanbanColumnProps {
  day: DayPlan;
  onAddItem: (dayId: string) => void;
  onEditItem: (item: TripItem) => void;
  canEdit: boolean;
  key?: string | number;
}

export const KanbanColumn = React.memo(({
  day,
  onAddItem,
  onEditItem,
  canEdit,
}: KanbanColumnProps) => {
  const { setNodeRef } = useDroppable({
    id: day.id,
  });

  return (
    <div 
      ref={setNodeRef}
      className="flex-shrink-0 w-[85vw] md:w-80 bg-zinc-900/50 rounded-2xl p-4 flex flex-col h-full border border-white/5 backdrop-blur-sm overflow-hidden"
    >
      <div className="flex items-center justify-between mb-4 px-2">
        <div>
          <h3 className="font-bold text-white">{format(new Date(day.date), 'EEEE')}</h3>
          <p className="text-xs text-zinc-400">{format(new Date(day.date), 'MMM d, yyyy')}</p>
        </div>
        <div className="bg-zinc-800 px-2 py-1 rounded-lg border border-white/5 text-[10px] font-bold text-zinc-500">
          {day.items.length} ITEMS
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <SortableContext items={day.items.map(i => i.id)} strategy={verticalListSortingStrategy}>
          {day.items.map((item) => (
            <SortableItem key={item.id} item={item} onEdit={onEditItem} canEdit={canEdit} />
          ))}
        </SortableContext>

        {canEdit && (
          <button
            onClick={() => onAddItem(day.id)}
            className="w-full py-3 border-2 border-dashed border-white/5 rounded-xl text-zinc-500 hover:text-zinc-300 hover:border-white/10 transition-all flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Plus size={16} />
            Add Item
          </button>
        )}
      </div>
    </div>
  );
});
