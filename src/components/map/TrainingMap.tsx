"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Dumbbell, GraduationCap, MapPin, Calendar } from "lucide-react";
import { useTranslation } from "react-i18next";

const makeIcon = (color: string, symbol = "") => new L.DivIcon({
  className: "custom-marker",
  html: `<div style="background-color:${color};width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 2px 5px rgba(0,0,0,0.3)"><div style="transform:rotate(45deg);display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:12px">${symbol}</div></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

interface TrainingLocation {
  id: string;
  name: string;
  description: string | null;
  category: string;
  latitude: number;
  longitude: number;
  address: string | null;
  rating: number;
}

interface Coach {
  id: string;
  full_name: string;
  location_lat: number | null;
  location_lng: number | null;
  location_address: string | null;
  specialties: string[] | null;
}

interface SportZone {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  member_count?: number | null;
}

interface GuildEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  startTime: string;
  guild?: { name: string } | null;
}

interface TrainingMapProps {
  locations?: TrainingLocation[];
  coaches?: Coach[];
  zones?: SportZone[];
  events?: GuildEvent[];
  userLocation?: { lat: number; lng: number } | null;
  onLocationClick?: (location: TrainingLocation) => void;
  onZoneClick?: (zone: SportZone) => void;
}

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => { map.setView(center, map.getZoom()); }, [center, map]);
  return null;
}

const TrainingMap = ({
  locations = [],
  coaches = [],
  zones = [],
  events = [],
  userLocation,
  onLocationClick,
  onZoneClick,
}: TrainingMapProps) => {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Patch Leaflet default icons once the browser is ready
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
      iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
      shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    });
    setMounted(true);
  }, []);

  const locationIcon = useMemo(() => makeIcon("#22c55e"),        []);
  const coachIcon    = useMemo(() => makeIcon("#8b5cf6"),        []);
  const zoneIcon     = useMemo(() => makeIcon("#f59e0b", "🏟"), []);
  const eventIcon    = useMemo(() => makeIcon("#ef4444", "📅"), []);

  const defaultCenter: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [34.05, -6.45]; // fallback: Maamora forest, Morocco

  // Use a stable key for the MapContainer to prevent "Map container is being reused" errors
  // during fast refresh or layout shifts.
  const mapKey = useMemo(() => {
    if (zones.length > 0) return `map-${zones[0].id}`;
    if (locations.length > 0) return `map-${locations[0].id}`;
    return "map-default";
  }, [zones, locations]);

  if (!mounted) return null;

  return (
    <MapContainer
      key={mapKey}
      center={defaultCenter}
      zoom={12}
      style={{ height: "100%", width: "100%", borderRadius: "0.75rem" }}
      className="z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {userLocation && <MapRecenter center={[userLocation.lat, userLocation.lng]} />}

      {/* User location marker */}
      {userLocation && (
        <Marker
          position={[userLocation.lat, userLocation.lng]}
          icon={new L.DivIcon({
            className: "user-marker",
            html: `<div style="background-color:#ef4444;width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 3px rgba(239,68,68,0.3)"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
          })}
        >
          <Popup>
            <div className="text-center"><strong>{t("map.yourLocation", "Your Location")}</strong></div>
          </Popup>
        </Marker>
      )}

      {/* Training locations */}
      {locations.map((loc) => (
        <Marker
          key={loc.id}
          position={[loc.latitude, loc.longitude]}
          icon={locationIcon}
          eventHandlers={{ click: () => onLocationClick?.(loc) }}
        >
          <Popup>
            <div className="p-1">
              <div className="flex items-center gap-2 mb-1">
                <Dumbbell className="w-4 h-4 text-green-500" />
                <strong>{loc.name}</strong>
              </div>
              <p className="text-xs text-muted-foreground capitalize">{loc.category}</p>
              {loc.address && <p className="text-xs mt-1">{loc.address}</p>}
              {loc.rating > 0 && <p className="text-xs mt-1">⭐ {loc.rating.toFixed(1)}</p>}
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Coaches */}
      {coaches
        .filter((c) => c.location_lat && c.location_lng)
        .map((coach) => (
          <Marker key={coach.id} position={[coach.location_lat!, coach.location_lng!]} icon={coachIcon}>
            <Popup>
              <div className="p-1">
                <div className="flex items-center gap-2 mb-1">
                  <GraduationCap className="w-4 h-4 text-purple-500" />
                  <strong>{coach.full_name}</strong>
                </div>
                {coach.specialties?.length && (
                  <p className="text-xs text-muted-foreground">{coach.specialties.join(", ")}</p>
                )}
                {coach.location_address && <p className="text-xs mt-1">{coach.location_address}</p>}
              </div>
            </Popup>
          </Marker>
        ))}

      {/* Sport Zones */}
      {zones
        .filter((z) => z.latitude != null && z.longitude != null)
        .map((zone) => (
          <Marker 
            key={zone.id} 
            position={[zone.latitude!, zone.longitude!]} 
            icon={zoneIcon}
            eventHandlers={{ click: () => onZoneClick?.(zone) }}
          >
            <Popup>
              <div className="p-1">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-4 h-4 text-amber-500" />
                  <strong>{zone.name}</strong>
                </div>
                {zone.category && (
                  <p className="text-xs text-muted-foreground capitalize">{zone.category.replace("_", " ")}</p>
                )}
                {zone.address && <p className="text-xs mt-1">{zone.address}</p>}
                {zone.member_count != null && (
                  <p className="text-xs mt-1">👥 {zone.member_count} {t("map.members", "members")}</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

      {/* Guild Events */}
      {events
        .filter((e) => e.latitude != null && e.longitude != null)
        .map((event) => (
          <Marker key={event.id} position={[event.latitude!, event.longitude!]} icon={eventIcon}>
            <Popup>
              <div className="p-1">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-red-500" />
                  <strong>{event.title}</strong>
                </div>
                {event.guild?.name && (
                  <p className="text-xs text-muted-foreground">{event.guild.name}</p>
                )}
                {event.location && <p className="text-xs mt-1">📍 {event.location}</p>}
                <p className="text-xs mt-1">🗓 {new Date(event.startTime).toLocaleDateString()}</p>
              </div>
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
};

export default TrainingMap;
