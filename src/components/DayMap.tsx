import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { TripItem } from "../types";

const isMac =
  typeof navigator !== "undefined" &&
  navigator.platform.toLowerCase().includes("mac");

// Fix Leaflet icon issue in React
const DefaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

L.Marker.prototype.options.icon = DefaultIcon;

const createNumberedIcon = (number: number) => {
  return L.divIcon({
    html: `<div class="flex items-center justify-center w-7 h-7 bg-zinc-900 text-white rounded-full border-2 border-white shadow-md font-bold text-xs">${number}</div>`,
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

const createAccommodationIcon = () => {
  return L.divIcon({
    html: `<div class="flex items-center justify-center w-8 h-8 bg-emerald-500 text-white rounded-xl border-2 border-white shadow-md" style="border-radius:10px">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    </div>`,
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

const createMarkerIcon = (item: TripItem, number: number) => {
  if (item.type === "accommodation") return createAccommodationIcon();
  return createNumberedIcon(number);
};

// Assigns contiguous 1, 2, 3... to non-accommodation items only (accommodation
// items ignore their number and show a house icon instead), so the numbered
// sequence never has a gap regardless of where accommodations fall in the list.
const getMarkerNumbers = (items: TripItem[]) => {
  let count = 0;
  return items.map((item) =>
    item.type === "accommodation" ? 0 : (count += 1),
  );
};

interface DayMapProps {
  items: TripItem[];
}

// Component to auto-fit bounds when markers change
const ChangeView = ({ items }: { items: TripItem[] }) => {
  const map = useMap();

  useEffect(() => {
    const validItems = items.filter(
      (item) => item.lat != null && item.lng != null,
    );
    if (validItems.length > 0) {
      const bounds = L.latLngBounds(
        validItems.map((item) => [item.lat!, item.lng!]),
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [items, map]);

  return null;
};

// Enables scroll-to-zoom only while Ctrl/Cmd is held, so scrolling the page
// over the map doesn't hijack it. Shows a brief hint otherwise.
const ScrollZoomHint = () => {
  const map = useMap();
  const [showHint, setShowHint] = useState(false);
  const hintTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    const isZoomModifier = (e: KeyboardEvent) =>
      e.key === "Control" || e.key === "Meta";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isZoomModifier(e)) map.scrollWheelZoom.enable();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (isZoomModifier(e)) map.scrollWheelZoom.disable();
    };
    const handleBlur = () => map.scrollWheelZoom.disable();

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      setShowHint(true);
      clearTimeout(hintTimeoutRef.current);
      hintTimeoutRef.current = setTimeout(() => setShowHint(false), 1200);
    };

    const container = map.getContainer();
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    container.addEventListener("wheel", handleWheel);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      container.removeEventListener("wheel", handleWheel);
      clearTimeout(hintTimeoutRef.current);
    };
  }, [map]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center transition-opacity duration-300 ${
        showHint ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="bg-black/70 text-white text-sm font-medium px-4 py-2 rounded-full shadow-lg">
        Hold {isMac ? "⌘" : "Ctrl"} + scroll to zoom
      </div>
    </div>
  );
};

export const DayMap = ({ items }: DayMapProps) => {
  const validItems = items.filter(
    (item) => item.lat != null && item.lng != null,
  );

  if (validItems.length === 0) {
    return (
      <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-500 border border-white/5 border-dashed rounded-2xl">
        <p className="text-sm font-medium">
          No locations available for this day
        </p>
      </div>
    );
  }

  // Default center if only one item
  const center: [number, number] = [validItems[0].lat!, validItems[0].lng!];
  const markerNumbers = getMarkerNumbers(validItems);

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-white/5 shadow-2xl relative z-0">
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%", background: "#18181b" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {validItems.map((item, index) => (
          <Marker
            key={item.id}
            position={[item.lat!, item.lng!]}
            icon={createMarkerIcon(item, markerNumbers[index])}
          >
            <Popup className="dark-popup">
              <div className="p-1">
                <p className="font-bold text-gray-900 m-0">{item.activity}</p>
                <p className="text-xs text-gray-500 m-0">{item.time}</p>
                <p className="text-xs text-gray-400 m-0">{item.location}</p>
              </div>
            </Popup>
          </Marker>
        ))}
        <ChangeView items={validItems} />
        <ScrollZoomHint />
      </MapContainer>
    </div>
  );
};
