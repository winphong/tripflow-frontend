import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  MoreVertical,
  MapPin,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { TripItem } from "../types";
import { cn } from "../utils/cn";
import { ItemIcon } from "./ItemIcon";

interface SortableItemProps {
  item: TripItem;
  onEdit: (item: TripItem) => void;
  canEdit: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  key?: string | number;
}

export const SortableItem = ({
  item,
  onEdit,
  canEdit,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: SortableItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group bg-zinc-900 border border-white/5 rounded-xl mb-3 shadow-sm transition-all overflow-hidden",
        isDragging
          ? "opacity-50 scale-100 shadow-2xl border-emerald-500/50"
          : "hover:border-white/10",
      )}
    >
      <div className="flex items-stretch">
        {/* Drag Handle (desktop) */}
        {canEdit && (
          <div
            {...attributes}
            {...listeners}
            style={{ touchAction: "none" }}
            className="hidden md:flex w-10 flex-col items-center justify-center gap-2 bg-white/5 border-r border-white/5 cursor-grab active:cursor-grabbing text-zinc-500 group-hover:text-zinc-300 transition-colors"
          >
            <GripVertical size={18} />
            <ItemIcon type={item.type} />
          </div>
        )}

        {/* Up/Down Arrows (mobile) */}
        {canEdit && (
          <div className="flex md:hidden w-10 flex-col items-center justify-center gap-1.5 bg-white/5 border-r border-white/5 text-zinc-500">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              aria-label="Move item up"
              className="p-1 rounded transition-colors disabled:opacity-25 disabled:cursor-not-allowed enabled:hover:text-zinc-200 enabled:hover:bg-white/5 enabled:cursor-pointer"
            >
              <ChevronUp size={18} />
            </button>
            <ItemIcon type={item.type} />
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              aria-label="Move item down"
              className="p-1 rounded transition-colors disabled:opacity-25 disabled:cursor-not-allowed enabled:hover:text-zinc-200 enabled:hover:bg-white/5 enabled:cursor-pointer"
            >
              <ChevronDown size={18} />
            </button>
          </div>
        )}

        {!canEdit && (
          <div className="w-10 flex flex-col items-center justify-center gap-2 bg-white/5 border-r border-white/5 cursor-default text-zinc-500 group-hover:text-zinc-300 transition-colors">
            <GripVertical size={18} />
            <ItemIcon type={item.type} />
          </div>
        )}

        {/* Content Area - Clickable to edit */}
        <div
          className={`flex-1 p-4 ${canEdit ? "cursor-pointer hover:bg-white/5" : ""} transition-colors min-w-0`}
          onClick={canEdit ? () => onEdit(item) : undefined}
        >
          <div className="flex justify-between items-start mb-1">
            <span className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">
              {item.time || "—"}
            </span>
            <div className="text-zinc-600 group-hover:text-zinc-400">
              <MoreVertical size={14} />
            </div>
          </div>
          <h4 className="font-semibold text-white mb-1">{item.activity}</h4>
          {item.location && (
            <div className="flex items-center gap-1 text-xs text-zinc-400 mb-2">
              <MapPin size={12} className="flex-shrink-0 text-zinc-500" />
              <span className="truncate">{item.location}</span>
            </div>
          )}
          {item.notes && (
            <p className="text-[11px] text-zinc-500 italic line-clamp-1 border-l-2 border-white/5 pl-2">
              {item.notes}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
