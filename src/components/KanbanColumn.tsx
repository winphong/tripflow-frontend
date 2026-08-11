import React from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus, MapPin, Pin } from "lucide-react";
import { format } from "date-fns";
import { DayPlan, TripItem } from "../types";
import { SortableItem } from "./SortableItem";
import { ItemIcon } from "./ItemIcon";

interface KanbanColumnProps {
  day: DayPlan;
  onAddItem: (dayId: string) => void;
  onEditItem: (item: TripItem) => void;
  onMoveItem: (itemId: string, direction: "up" | "down") => void;
  isFirstDay: boolean;
  isLastDay: boolean;
  canEdit: boolean;
}

const PinnedItem = ({
  item,
  onEdit,
  canEdit,
}: {
  item: TripItem;
  onEdit: (item: TripItem) => void;
  canEdit: boolean;
}) => (
  <div className="group bg-zinc-900 border border-white/5 rounded-xl mb-3 overflow-hidden opacity-90">
    <div className="flex items-stretch">
      <div className="w-10 flex flex-col items-center justify-center gap-2 bg-white/[0.03] border-r border-white/5 text-zinc-600">
        <Pin size={13} />
        <ItemIcon type={item.type} />
      </div>
      <div
        className={`flex-1 p-4 ${canEdit ? "cursor-pointer hover:bg-white/5" : ""} transition-colors min-w-0`}
        onClick={canEdit ? () => onEdit(item) : undefined}
      >
        <div className="flex justify-between items-start mb-1">
          <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider">
            All day
          </span>
        </div>
        <h4 className="font-semibold text-white mb-1">{item.activity}</h4>
        {item.location && (
          <div className="flex items-center gap-1 text-xs text-zinc-500">
            <MapPin size={12} className="flex-shrink-0" />
            <span className="truncate">{item.location}</span>
          </div>
        )}
      </div>
    </div>
  </div>
);

export const KanbanColumn = React.memo(
  ({
    day,
    onAddItem,
    onEditItem,
    onMoveItem,
    isFirstDay,
    isLastDay,
    canEdit,
  }: KanbanColumnProps) => {
    const { setNodeRef } = useDroppable({ id: day.id });

    const pinnedItems = day.items.filter((i) => !i.time);
    const sortableItems = day.items.filter((i) => i.time);

    return (
      <div
        ref={setNodeRef}
        className="flex-shrink-0 w-full md:w-80 md:h-full bg-zinc-900/50 rounded-2xl p-4 flex flex-col border border-white/5 backdrop-blur-sm"
      >
        <div className="flex items-center justify-between px-2 sticky top-[-16px] md:top-[-36px] z-20 bg-zinc-950/95 backdrop-blur-sm py-3">
          <div>
            <h3 className="font-bold text-white">
              {format(new Date(day.date), "EEEE")}
            </h3>
            <p className="text-xs text-zinc-400">
              {format(new Date(day.date), "MMM d, yyyy")}
            </p>
          </div>
          <div className="bg-zinc-800 px-2 py-1 rounded-lg border border-white/5 text-[10px] font-bold text-zinc-500">
            {day.items.length} ITEMS
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide min-h-[120px]">
          {pinnedItems.map((item) => (
            <PinnedItem
              key={item.id}
              item={item}
              onEdit={onEditItem}
              canEdit={canEdit}
            />
          ))}

          {pinnedItems.length > 0 && sortableItems.length > 0 && (
            <div className="border-t border-white/5 mb-3" />
          )}

          <SortableContext
            items={sortableItems.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            {sortableItems.map((item, index) => (
              <SortableItem
                key={item.id}
                item={item}
                onEdit={onEditItem}
                canEdit={canEdit}
                canMoveUp={index > 0 || !isFirstDay}
                canMoveDown={index < sortableItems.length - 1 || !isLastDay}
                onMoveUp={() => onMoveItem(item.id, "up")}
                onMoveDown={() => onMoveItem(item.id, "down")}
              />
            ))}
          </SortableContext>

          {canEdit && (
            <button
              onClick={() => onAddItem(day.id)}
              className="w-full py-3 border-2 border-dashed border-white/5 rounded-xl text-zinc-500 hover:text-zinc-300 hover:border-white/10 transition-all flex items-center justify-center gap-2 text-sm font-medium cursor-pointer"
            >
              <Plus size={16} />
              Add Item
            </button>
          )}
        </div>
      </div>
    );
  },
);
