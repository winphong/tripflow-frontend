import React, { useState } from "react";
import { Map, X, Loader } from "lucide-react";
import { TripItem } from "../types";
import { Modal } from "./Modal";
import { Select } from "./Select";
import * as api from "../api";

interface TripItemFormProps {
  item: Partial<TripItem>;
  onSave: (item: TripItem) => void;
  onCancel: () => void;
  onDelete?: (id: string) => void;
}

export const TripItemForm = ({
  item,
  onSave,
  onCancel,
  onDelete,
}: TripItemFormProps) => {
  const [formData, setFormData] = useState<Partial<TripItem>>(item);
  const [syncing, setSyncing] = useState(false);

  const extractPlaceFromUrl = (url: string): string | null => {
    // /maps/place/Place+Name/@ — most common share link
    const placeMatch = url.match(/\/maps\/place\/([^/@]+)/);
    if (placeMatch)
      return decodeURIComponent(placeMatch[1].replace(/\+/g, " "));

    // /maps/search/Query/
    const searchMatch = url.match(/\/maps\/search\/([^/]+)/);
    if (searchMatch)
      return decodeURIComponent(searchMatch[1].replace(/\+/g, " "));

    // ?q=Name (only when not lat,lng format)
    const qMatch = url.match(/[?&]q=([^&]+)/);
    if (qMatch && !/^-?\d+\.\d+,-?\d+\.\d+$/.test(qMatch[1]))
      return decodeURIComponent(qMatch[1].replace(/\+/g, " "));

    return null;
  };

  const extractCoordsFromUrl = (url: string) => {
    if (!url) return null;

    // Pattern 1: @lat,lng (standard maps URL)
    const atPattern = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
    const atMatch = url.match(atPattern);
    if (atMatch) {
      return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
    }

    // Pattern 2: q=lat,lng (query parameter)
    const qPattern = /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/;
    const qMatch = url.match(qPattern);
    if (qMatch) {
      return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
    }

    // Pattern 3: ll=lat,lng (another common query param)
    const llPattern = /[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/;
    const llMatch = url.match(llPattern);
    if (llMatch) {
      return { lat: parseFloat(llMatch[1]), lng: parseFloat(llMatch[2]) };
    }

    return null;
  };

  const handleSyncCoords = async () => {
    if (!formData.mapLink) return;
    setSyncing(true);
    try {
      let url = formData.mapLink;
      let coords = extractCoordsFromUrl(url);
      let place = extractPlaceFromUrl(url);

      // Step 1: Resolve shortened Google Maps URLs (maps.app.goo.gl)
      if (!coords && /maps\.app\.goo\.gl/.test(url)) {
        try {
          url = await api.resolveUrl(url);
          coords = extractCoordsFromUrl(url);
          place = place ?? extractPlaceFromUrl(url);
        } catch {
          // continue — will fall through to Nominatim
        }
      }

      // Step 2: No coords yet — geocode via Nominatim using place name or location field
      if (!coords) {
        const query = place ?? formData.location;
        if (query) {
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
              { headers: { 'Accept-Language': 'en' } }
            );
            const results = await res.json();
            if (results[0]) {
              coords = { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) };
            }
          } catch {
            // Nominatim unavailable
          }
        }
      }

      if (coords || place) {
        setFormData((prev) => ({
          ...prev,
          ...(coords && { lat: coords.lat, lng: coords.lng }),
          ...(place && !prev.location && { location: place }),
        }));
      } else {
        alert("Could not find coordinates. Try a full Google Maps URL or fill in the location name first.");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      lat: formData.lat ?? null,
      lng: formData.lng ?? null,
    } as unknown as TripItem);
  };

  return (
    <Modal onClose={onCancel} closeOnBackdrop={false}>
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <h3 className="text-xl font-bold text-white">
            {item.id ? "Edit Activity" : "Add Activity"}
          </h3>
          <button
            onClick={onCancel}
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={24} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 max-h-[70vh] overflow-y-auto scrollbar-hide"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Time (optional)
              </label>
              <div className="flex gap-1">
                <Select
                  className="flex-1"
                  value={formData.time ? formData.time.split(":")[0] : ""}
                  onChange={(e) => {
                    const h = e.target.value;
                    const m = formData.time ? formData.time.split(":")[1] : "00";
                    setFormData({ ...formData, time: h ? `${h}:${m}` : undefined });
                  }}
                >
                  <option value="">--</option>
                  {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")).map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </Select>
                <Select
                  className="flex-1"
                  value={formData.time ? formData.time.split(":")[1] : "00"}
                  onChange={(e) => {
                    const h = formData.time ? formData.time.split(":")[0] : "";
                    setFormData({ ...formData, time: h ? `${h}:${e.target.value}` : undefined });
                  }}
                >
                  {["00", "10", "20", "30", "40", "50"].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Type
              </label>
              <Select
                className="w-full"
                value={formData.type || "activity"}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value as TripItem["type"] })
                }
              >
                <option value="activity">Activity</option>
                <option value="food">Food</option>
                <option value="desserts">Desserts</option>
                <option value="accommodation">Accommodation</option>
                <option value="travel">Travel</option>
                <option value="landmark">Landmark</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              Activity Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Eiffel Tower Visit"
              className="w-full px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
              value={formData.activity || ""}
              onChange={(e) =>
                setFormData({ ...formData, activity: e.target.value })
              }
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              Location
            </label>
            <input
              type="text"
              placeholder="e.g. Champ de Mars, 5 Av. Anatole France"
              className="w-full px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
              value={formData.location || ""}
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              Maps Link (Optional)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://maps.google.com/..."
                className="flex-1 px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
                value={formData.mapLink || ""}
                onChange={(e) => {
                  const url = e.target.value;
                  const place = extractPlaceFromUrl(url);
                  setFormData((prev) => ({
                    ...prev,
                    mapLink: url,
                    ...(!prev.location && place ? { location: place } : {}),
                  }));
                }}
              />
              <button
                type="button"
                onClick={handleSyncCoords}
                disabled={!formData.mapLink || syncing}
                className="px-3 py-2 bg-zinc-800 text-zinc-400 rounded-xl border border-white/5 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 text-xs font-bold cursor-pointer"
                title="Extract coordinates from link"
              >
                {syncing ? <Loader size={16} className="animate-spin" /> : <Map size={16} />}
                {syncing ? "Syncing…" : "Sync"}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              Notes
            </label>
            <textarea
              rows={3}
              placeholder="Any extra details..."
              className="w-full px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all resize-none"
              value={formData.notes || ""}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Latitude (Optional)
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 48.8584"
                className="w-full px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
                value={formData.lat || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    lat: e.target.value
                      ? parseFloat(e.target.value)
                      : undefined,
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Longitude (Optional)
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 2.2945"
                className="w-full px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
                value={formData.lng || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    lng: e.target.value
                      ? parseFloat(e.target.value)
                      : undefined,
                  })
                }
              />
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            {item.id && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(item.id!)}
                className="px-4 py-2 text-red-400 font-bold text-sm hover:bg-red-400/10 rounded-xl transition-colors cursor-pointer"
              >
                Delete
              </button>
            )}
            <div className="flex-1" />
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 bg-zinc-800 text-zinc-400 font-bold rounded-xl hover:bg-zinc-700 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-emerald-500 text-zinc-950 font-bold rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
    </Modal>
  );
};
