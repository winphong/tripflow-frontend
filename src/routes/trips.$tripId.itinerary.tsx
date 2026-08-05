import { createRoute } from "@tanstack/react-router";
import { tripIdRoute } from "./trips.$tripId";
import { Map } from "lucide-react";
import { format, parse } from "date-fns";
import { TimelineItem } from "../components/TimelineItem";
import { DayMap } from "../components/DayMap";
import { Modal } from "../components/Modal";
import { useTripContext } from "../context/TripContext";

export const itineraryRoute = createRoute({
  getParentRoute: () => tripIdRoute,
  path: "itinerary",
  component: ItineraryView,
});

function ItineraryView() {
  const {
    days,
    mapModalItems,
    setMapModalItems,
    canEdit,
    setEditingItem,
    deleteItem,
  } = useTripContext();

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {days.map((day, idx) => (
        <div key={day.id} className="relative">
          <div className="top-[-16px] md:top-[-36px] z-20 flex items-center gap-3 mb-4 sticky bg-zinc-950/95 backdrop-blur-sm py-2">
            <div className="w-9 h-9 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center text-base font-bold">
              {idx + 1}
            </div>
            <div className="flex-1">
              <h3 className="text-base font-semibold">
                {format(
                  parse(day.date, "yyyy-MM-dd", new Date()),
                  "EEEE, MMM do",
                )}
              </h3>
              <p className="text-sm text-zinc-400">
                {day.items.length} items planned
              </p>
            </div>
            {day.items.some((i) => i.lat != null && i.lng != null) && (
              <button
                onClick={() => setMapModalItems(day.items)}
                className="p-2 text-zinc-500 hover:text-emerald-400 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                title="View day map"
              >
                <Map size={16} />
              </button>
            )}
          </div>

          <div className="space-y-4 border-white/5">
            {[...day.items]
              .sort((a, b) => {
                if (!a.time && !b.time) return 0;
                if (!a.time) return -1;
                if (!b.time) return 1;
                return a.time.localeCompare(b.time);
              })
              .map((item) => (
                <TimelineItem
                  key={item.id}
                  item={item}
                  date={day.date}
                  onEdit={() => setEditingItem({ dayId: day.id, item })}
                  onDelete={() => deleteItem(item.id)}
                  canEdit={canEdit}
                />
              ))}
          </div>
        </div>
      ))}
      {mapModalItems && (
        <Modal
          onClose={() => setMapModalItems(null)}
          className="max-w-[90vw] overflow-visible
"
        >
          <div className="h-[80vh] w-full min-w-[300px]">
            <DayMap items={mapModalItems} />
          </div>
        </Modal>
      )}
    </div>
  );
}
