import { useRef, useState } from "react";
import { MapPin, ExternalLink, Copy } from "lucide-react";
import { differenceInMinutes, format, parse } from "date-fns";
import { TripItem } from "../types";
import { cn } from "../utils/cn";
import { ItemIcon } from "./ItemIcon";

const CURRENT_WINDOW_MINUTES = 60;

const isItemCurrent = (date: string, time?: string) => {
  if (!time) return false;
  if (date !== format(new Date(), "yyyy-MM-dd")) return false;
  const itemDateTime = parse(`${date} ${time}`, "yyyy-MM-dd HH:mm", new Date());
  const minutesSince = differenceInMinutes(new Date(), itemDateTime);
  return minutesSince >= 0 && minutesSince < CURRENT_WINDOW_MINUTES;
};

interface TimelineItemProps {
  item: TripItem;
  date: string;
  onEdit: () => void;
  onDelete: () => void;
  canEdit: boolean;
  key?: string | number;
}

export const TimelineItem = ({
  item,
  date,
  onEdit,
  onDelete,
  canEdit,
}: TimelineItemProps) => {
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCurrent = isItemCurrent(date, item.time);

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setToast("Copied!");
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setToast(null), 1500);
    } catch {
      // clipboard permission denied or unavailable
    }
  };

  return (
    <div className="relative pl-8 sm:pb-6 pb-2 last:pb-0 group">
      {/* Line */}
      <div className="absolute left-[11px] top-0 bottom-0 w-[2px] bg-white/5 group-last:bottom-20" />

      {/* Dot */}
      <div
        className={cn(
          "absolute left-0 top-11.5 w-6 h-6 rounded-full border-4 border-zinc-950 flex items-center justify-center z-10 transition-all duration-500",
          isCurrent
            ? "bg-emerald-500 scale-125 shadow-lg shadow-emerald-500/20"
            : "bg-zinc-300",
        )}
      >
        {isCurrent && (
          <div className="w-1.5 h-1.5 bg-zinc-950 rounded-full animate-pulse" />
        )}
      </div>

      <div
        className={cn(
          "relative bg-zinc-900/50 backdrop-blur-sm rounded-2xl p-3 border transition-all duration-300",
          isCurrent
            ? "border-emerald-500/50 shadow-xl ring-4 ring-emerald-500/5"
            : "border-white/5 hover:border-white/10",
        )}
      >
        {toast && (
          <div className="absolute top-2 right-2 z-20 px-2 py-1 rounded-full bg-zinc-800 text-emerald-400 text-xs font-medium shadow-lg pointer-events-none">
            {toast}
          </div>
        )}
        <div className="flex flex-col justify-between gap-2">
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex items-center gap-3">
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
            <button
              type="button"
              onClick={() => handleCopy(item.activity)}
              title="Click to copy"
              className="text-base font-semibold text-white text-left bg-transparent border-0 p-0 cursor-pointer hover:text-zinc-300 transition-colors"
            >
              <div className="flex items-center gap-2 max-w-2xs md:max-w-2xl">
                {item.activity}
                <Copy size={13} className="text-zinc-600 shrink-0" />
              </div>
            </button>
            {(item.mapLink || item.location) && (
              <div className="flex flex-wrap gap-2 text-sm text-zinc-400 overflow-hidden">
                <div className="flex flex-col items-start gap-1.5">
                  {item.location && (
                    <button
                      type="button"
                      onClick={() => handleCopy(item.location)}
                      title="Click to copy"
                      className="flex items-center gap-1 max-w-2xs md:max-w-2xl bg-transparent border-0 p-0 text-left cursor-pointer hover:text-zinc-300 transition-colors"
                    >
                      <MapPin size={16} className="text-zinc-500 shrink-0" />
                      <span className="overflow-hidden truncate">
                        {item.location}
                      </span>
                      <Copy size={13} className="text-zinc-600 shrink-0" />
                    </button>
                  )}
                  {item.mapLink && (
                    <a
                      href={item.mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 max-w-2xs md:max-w-2xl hover:text-zinc-300 transition-colors"
                      title="Open in Maps"
                    >
                      <ExternalLink size={13} className="shrink-0" />
                      <span className="truncate">{item.mapLink}</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              <button
                onClick={onEdit}
                className="px-2 py-1 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-sm font-medium cursor-pointer"
              >
                Edit
              </button>
              <button
                onClick={onDelete}
                className="px-2 py-1 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors text-sm font-medium cursor-pointer"
              >
                Delete
              </button>
            </div>
          )}

          {item.notes && (
            <div className="bg-white/5 rounded-xl p-3 border border-white/5 italic text-sm text-zinc-400">
              {item.notes}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
