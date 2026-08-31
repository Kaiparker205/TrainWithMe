"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Loader2, LocateFixed } from "lucide-react";

// Fix default Leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

export interface PickedLocation {
  lat: number;
  lng: number;
  address: string;
}

interface ClickHandlerProps {
  onPick: (lat: number, lng: number) => void;
}

function ClickHandler({ onPick }: ClickHandlerProps) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface LocationPickerMapProps {
  value: PickedLocation | null;
  onChange: (loc: PickedLocation) => void;
  height?: string;
}

export function LocationPickerMap({ value, onChange, height = "220px" }: LocationPickerMapProps) {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  async function handlePick(lat: number, lng: number) {
    setLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { "Accept-Language": "en" } }
      );
      const data = await res.json();
      const address: string = data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      onChange({ lat, lng, address });
    } catch {
      onChange({ lat, lng, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
    } finally {
      setLoading(false);
    }
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await handlePick(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
      },
      () => setLocating(false)
    );
  }

  if (!mounted) return <div style={{ height }} className="bg-muted animate-pulse rounded-lg" />;

  // Default to Morocco's Maamora forest (between Rabat and Kénitra) when no location is picked yet
  const center: [number, number] = value
    ? [value.lat, value.lng]
    : [34.05, -6.45];

  return (
    <div className="space-y-2">
      <div className="relative rounded-lg overflow-hidden border border-border" style={{ height }}>
        <MapContainer center={center} zoom={value ? 14 : 11} style={{ height: "100%", width: "100%" }} className="z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={handlePick} />
          {value && <Marker position={[value.lat, value.lng]} />}
        </MapContainer>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating || loading}
          className="absolute top-2 right-2 z-10 bg-background/90 border border-border rounded-md px-2 py-1.5 text-xs flex items-center gap-1.5 shadow hover:bg-background transition-colors disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <LocateFixed className="w-3.5 h-3.5 text-primary" />
          )}
          Use current location
        </button>

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        )}

        {/* Hint overlay (only when no location selected yet) */}
        {!value && !loading && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
            <span className="bg-background/80 text-xs text-muted-foreground px-2 py-1 rounded-full border border-border flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              Click the map to pick a location
            </span>
          </div>
        )}
      </div>

      {value && (
        <p className="text-xs text-muted-foreground flex items-start gap-1">
          <MapPin className="w-3 h-3 mt-0.5 shrink-0 text-primary" />
          <span className="line-clamp-2">{value.address}</span>
        </p>
      )}
    </div>
  );
}
