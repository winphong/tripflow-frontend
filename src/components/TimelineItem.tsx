import React from "react";
import { MapPin, ExternalLink } from "lucide-react";
import { TripItem } from "../types";
import { cn } from "../utils/cn";
import { ItemIcon } from "./ItemIcon";

interface TimelineItemProps {
  item: TripItem;
  isCurrent: boolean;
  onEdit: () => void;
  onDelete: () => void;
  canEdit: boolean;
  key?: string | number;
}

export const TimelineItem = ({
  item,
  isCurrent,
  onEdit,
  onDelete,
  canEdit,
}: TimelineItemProps) => (
  <div className="relative pl-8 sm:pb-6 pb-2 last:pb-0 group">
    {/* Line */}
    <div className="absolute left-[11px] top-0 bottom-0 w-[2px] bg-white/5 group-last:bottom-auto" />

    {/* Dot */}
    <div
      className={cn(
        "absolute left-0 top-1 w-6 h-6 rounded-full border-4 border-zinc-950 flex items-center justify-center z-10 transition-all duration-500",
        isCurrent
          ? "bg-emerald-500 scale-125 shadow-lg shadow-emerald-500/20"
          : "bg-zinc-800",
      )}
    >
      {isCurrent && (
        <div className="w-1.5 h-1.5 bg-zinc-950 rounded-full animate-pulse" />
      )}
    </div>

    <div
      className={cn(
        "bg-zinc-900/50 backdrop-blur-sm rounded-2xl p-3 border transition-all duration-300",
        isCurrent
          ? "border-emerald-500/50 shadow-xl ring-4 ring-emerald-500/5"
          : "border-white/5 hover:border-white/10",
      )}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            {item.time ? (
              <span
                className={cn(
                  "font-mono text-sm font-bold px-2 py-0.5 rounded",
                  isCurrent
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-400",
                )}
              >
                {item.time}
              </span>
            ) : (
              <span className="font-mono text-sm font-bold px-2 py-0.5 rounded bg-zinc-800/50 text-zinc-600">
                —
              </span>
            )}
            <div className="flex items-center gap-1 text-zinc-500">
              <ItemIcon type={item.type} />
              <span className="text-[10px] uppercase tracking-widest font-bold">
                {item.type}
              </span>
            </div>
          </div>
          <h3 className="text-base font-semibold text-white mb-2">
            {item.activity}
          </h3>
          <div className="flex flex-wrap gap-2 text-sm text-zinc-400 overflow-hidden">
            {item.location && (
              <div className="flex items-center gap-1.5">
                <MapPin size={16} className="text-zinc-500" />
                <span>{item.location}</span>
              </div>
            )}
            {item.mapLink && (
              <a
                href={item.mapLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Open in Maps"
              >
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            <button
              onClick={onEdit}
              className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-sm font-medium cursor-pointer"
            >
              Edit
            </button>
            <button
              onClick={onDelete}
              className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors text-sm font-medium cursor-pointer"
            >
              Delete
            </button>
          </div>
        )}

        {item.notes && (
          <div className="md:w-1/3 bg-white/5 rounded-xl p-3 border border-white/5 italic text-sm text-zinc-400">
            {item.notes}
          </div>
        )}
      </div>
    </div>
  </div>
);
