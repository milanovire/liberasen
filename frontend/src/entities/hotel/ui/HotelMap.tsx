import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Hotel } from "../model/types";
import { geocodeAddress, type GeoPoint } from "../../../shared/lib/geocode";
import "./HotelMap.scss";

interface HotelMapProps {
  hotel: Hotel;
  className?: string;
}

const pinIcon = L.divIcon({
  className: "hotel-map__pin",
  html: '<span class="hotel-map__pin-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 22],
});

export const HotelMap = ({ hotel, className = "" }: HotelMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [point, setPoint] = useState<GeoPoint | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  const query = [hotel.address, hotel.city, hotel.country]
    .filter(Boolean)
    .join(", ");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setPoint(null);

    geocodeAddress(query).then((result) => {
      if (cancelled) return;
      setPoint(result);
      setFailed(result === null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [query]);

  useEffect(() => {
    if (!containerRef.current || !point) return;

    if (!mapRef.current) {
      const map = L.map(containerRef.current, { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    const latLng: L.LatLngExpression = [point.lat, point.lon];

    if (markerRef.current) {
      markerRef.current.setLatLng(latLng);
      markerRef.current.setPopupContent(hotel.name);
    } else {
      markerRef.current = L.marker(latLng, { icon: pinIcon })
        .addTo(map)
        .bindPopup(hotel.name);
    }

    map.setView(latLng, 15);
    requestAnimationFrame(() => map.invalidateSize());
  }, [point, hotel.name]);

  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    },
    [],
  );

  return (
    <div className={`hotel-map ${className}`}>
      <div ref={containerRef} className="hotel-map__canvas" />
      {loading && <div className="hotel-map__status">Locating…</div>}
      {failed && (
        <div className="hotel-map__status">
          Location unavailable{query ? ` for “${query}”` : ""}.
        </div>
      )}
    </div>
  );
};
