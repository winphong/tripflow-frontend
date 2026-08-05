import { useEffect, useState } from "react";
import { Modal } from "./Modal";
import {
  History,
  X,
  Plus,
  Pencil,
  Trash2,
  ArrowRightLeft,
  ListOrdered,
  UserPlus,
  UserMinus,
  UserCheck,
  Upload,
} from "lucide-react";
import type { AuditLogEntry, TripItem } from "../types";
import * as api from "../api";

interface AuditLogModalProps {
  tripId: string;
  onClose: () => void;
}

function formatValue(v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  return String(v);
}

function changedFieldDiffs(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
): { field: string; before: unknown; after: unknown }[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  keys.delete("id");
  return [...keys]
    .filter((k) => JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k]))
    .map((k) => ({ field: k, before: before?.[k], after: after?.[k] }));
}

function DiffList({
  diffs,
}: {
  diffs: { field: string; before: unknown; after: unknown }[];
}) {
  return (
    <div className="text-xs text-zinc-500 mt-1 space-y-0.5">
      {diffs.map((d) => (
        <div key={d.field}>
          <span className="text-zinc-600">{d.field}:</span>{" "}
          {formatValue(d.before)} → {formatValue(d.after)}
        </div>
      ))}
    </div>
  );
}

function describeEntry(entry: AuditLogEntry): {
  icon: React.ReactNode;
  text: string;
  detail?: React.ReactNode;
} {
  const d = entry.details ?? {};
  switch (entry.action) {
    case "create_trip":
      return { icon: <Plus size={14} />, text: `created the trip "${d.name}"` };
    case "delete_trip":
      return { icon: <Trash2 size={14} />, text: `deleted the trip "${d.name}"` };
    case "create_day":
      return { icon: <Plus size={14} />, text: `added a day (${d.date})` };
    case "delete_day": {
      const items = (d.items as TripItem[] | undefined) ?? [];
      const suffix = items.length > 0 ? `, ${items.length} item(s)` : "";
      return { icon: <Trash2 size={14} />, text: `removed a day (${d.date}${suffix})` };
    }
    case "create_item": {
      const item = d.item as TripItem | undefined;
      return {
        icon: <Plus size={14} />,
        text: `added "${item?.activity}" (${item?.type})`,
      };
    }
    case "update_item": {
      const before = d.before as Record<string, unknown> | null | undefined;
      const after = d.after as Record<string, unknown> | null | undefined;
      const diffs = changedFieldDiffs(before, after);
      return {
        icon: <Pencil size={14} />,
        text: "updated an item",
        detail: diffs.length > 0 ? <DiffList diffs={diffs} /> : undefined,
      };
    }
    case "delete_item": {
      const item = d.item as TripItem | null | undefined;
      return {
        icon: <Trash2 size={14} />,
        text: item?.activity ? `deleted "${item.activity}"` : "deleted an item",
      };
    }
    case "reorder_items": {
      const before = (d.before as { id: string; activity: string }[] | undefined) ?? [];
      const after = (d.after as { id: string; activity: string }[] | undefined) ?? [];
      const hasOrder = before.length > 0 && after.length > 0;
      return {
        icon: <ListOrdered size={14} />,
        text: "reordered items",
        detail: hasOrder ? (
          <div className="text-xs text-zinc-500 mt-1 space-y-0.5">
            <div>
              <span className="text-zinc-600">before:</span>{" "}
              {before.map((i) => i.activity).join(" → ")}
            </div>
            <div>
              <span className="text-zinc-600">after:</span>{" "}
              {after.map((i) => i.activity).join(" → ")}
            </div>
          </div>
        ) : undefined,
      };
    }
    case "move_item": {
      const item = d.item as TripItem | undefined;
      const before = d.before as { dayId?: string; date?: string; index?: number } | undefined;
      const after = d.after as { dayId?: string; date?: string; index?: number } | undefined;
      const hasDates = before?.date && after?.date;
      return {
        icon: <ArrowRightLeft size={14} />,
        text: item?.activity
          ? `moved "${item.activity}" to another day`
          : "moved an item to another day",
        detail: hasDates ? (
          <DiffList diffs={[{ field: "day", before: before!.date, after: after!.date }]} />
        ) : undefined,
      };
    }
    case "import_csv":
      return {
        icon: <Upload size={14} />,
        text: `imported ${d.daysCreated} day(s) from CSV`,
      };
    case "create_invite":
      return { icon: <UserPlus size={14} />, text: `invited ${d.email} as ${d.role}` };
    case "revoke_invite":
      return { icon: <UserMinus size={14} />, text: `revoked invite for ${d.email}` };
    case "respond_invite":
      return {
        icon: <UserCheck size={14} />,
        text: d.action === "accept" ? "accepted an invite" : "declined an invite",
      };
    default:
      return { icon: <Pencil size={14} />, text: entry.action };
  }
}

export function AuditLogModal({ tripId, onClose }: AuditLogModalProps) {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .fetchAuditLog(tripId)
      .then(setEntries)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load activity log"),
      )
      .finally(() => setLoading(false));
  }, [tripId]);

  return (
    <Modal onClose={onClose} className="max-w-lg">
      <div className="p-6 border-b border-white/5 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <History size={18} className="text-emerald-400" />
          </div>
          <h3 className="text-xl font-bold text-white">Activity Log</h3>
        </div>
        <button
          onClick={onClose}
          className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <div className="p-6">
        {loading && <p className="text-sm text-zinc-600 text-center py-2">Loading…</p>}
        {!loading && error && (
          <p className="text-sm text-red-400 text-center py-2">{error}</p>
        )}
        {!loading && !error && entries.length === 0 && (
          <p className="text-sm text-zinc-600 text-center py-2">No activity yet.</p>
        )}
        {!loading && !error && entries.length > 0 && (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {entries.map((entry) => {
              const { icon, text, detail } = describeEntry(entry);
              return (
                <div
                  key={entry.id}
                  className="flex items-start gap-3 px-4 py-3 bg-zinc-800/50 border border-white/5 rounded-xl"
                >
                  <div className="w-7 h-7 rounded-lg bg-zinc-700/50 flex items-center justify-center text-zinc-400 shrink-0 mt-0.5">
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-zinc-200">
                      <span className="font-semibold text-white">{entry.userEmail}</span>{" "}
                      {text}
                    </p>
                    {detail}
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
