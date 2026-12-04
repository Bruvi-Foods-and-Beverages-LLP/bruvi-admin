"use client";

import * as React from "react";
import { Crosshair, Layers, Loader2, MapPin } from "lucide-react";
import { loadGoogleMapsScript } from "@/lib/maps/google-maps-loader";
import { cn } from "@/lib/utils/cn";

export interface HyperlocalServiceabilityMapProps {
  storeName: string;
  storeLat: number;
  storeLng: number;
  dropLat: number;
  dropLng: number;
  onDropChange: (lat: number, lng: number) => void;
  /** null = not checked yet, true = serviceable (green circle), false = unserviceable (red circle) */
  serviceable: boolean | null;
  distanceKm: number | null;
}

export function HyperlocalServiceabilityMap({
  storeName,
  storeLat,
  storeLng,
  dropLat,
  dropLng,
  onDropChange,
  serviceable,
  distanceKm,
}: HyperlocalServiceabilityMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<google.maps.Map | null>(null);
  const storeMarkerRef = React.useRef<google.maps.Marker | null>(null);
  const dropMarkerRef = React.useRef<google.maps.Marker | null>(null);
  const circleRef = React.useRef<google.maps.Circle | null>(null);
  const lineRef = React.useRef<{ setMap: (m: any) => void; setPath: (p: any) => void; setOptions: (o: any) => void } | null>(null);
  const onDropChangeRef = React.useRef(onDropChange);
  React.useEffect(() => {
    onDropChangeRef.current = onDropChange;
  }, [onDropChange]);

  const [mapType, setMapType] = React.useState<"roadmap" | "hybrid">("roadmap");
  const [loading, setLoading] = React.useState(true);
  const [mapError, setMapError] = React.useState(false);

  // Initialize map once for this store location
  React.useEffect(() => {
    if (!containerRef.current) return;
    let active = true;

    async function init() {
      setLoading(true);
      setMapError(false);
      try {
        const google = await loadGoogleMapsScript();
        if (!active || !containerRef.current) return;

        const storePos = { lat: storeLat, lng: storeLng };
        const dropPos = { lat: dropLat, lng: dropLng };

        const map = new google.maps.Map(containerRef.current, {
          center: storePos,
          zoom: 13,
          mapTypeId: google.maps.MapTypeId.ROADMAP,
          disableDefaultUI: true,
          zoomControl: true,
          scrollwheel: true,
          gestureHandling: "greedy",
          clickableIcons: false,
          styles: [
            { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
          ],
        });
        mapRef.current = map;

        const storePinIcon = {
          url:
            "data:image/svg+xml;charset=UTF-8," +
            encodeURIComponent(`
              <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M14 0C6.26801 0 0 6.26801 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.26801 21.732 0 14 0ZM14 19.25C16.8995 19.25 19.25 16.8995 19.25 14C19.25 11.1005 16.8995 8.75 14 8.75C11.1005 8.75 8.75 11.1005 8.75 14C8.75 16.8995 11.1005 19.25 14 19.25Z" fill="#0F2340"/>
                <circle cx="14" cy="14" r="5" fill="#FFFFFF"/>
              </svg>
            `),
          scaledSize: new google.maps.Size(28, 36),
          anchor: new google.maps.Point(14, 36),
        };

        const dropPinIcon = {
          url:
            "data:image/svg+xml;charset=UTF-8," +
            encodeURIComponent(`
              <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M14 0C6.26801 0 0 6.26801 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.26801 21.732 0 14 0ZM14 19.25C16.8995 19.25 19.25 16.8995 19.25 14C19.25 11.1005 16.8995 8.75 14 8.75C11.1005 8.75 8.75 11.1005 8.75 14C8.75 16.8995 11.1005 19.25 14 19.25Z" fill="#16A34A"/>
                <circle cx="14" cy="14" r="5" fill="#FFFFFF"/>
              </svg>
            `),
          scaledSize: new google.maps.Size(28, 36),
          anchor: new google.maps.Point(14, 36),
        };

        storeMarkerRef.current = new google.maps.Marker({
          position: storePos,
          map,
          draggable: false,
          icon: storePinIcon,
          title: `${storeName} (Store)`,
          zIndex: 2,
        });

        const dropMarker = new google.maps.Marker({
          position: dropPos,
          map,
          draggable: true,
          icon: dropPinIcon,
          title: "Drop location (drag or click map)",
          zIndex: 3,
        });
        dropMarkerRef.current = dropMarker;

        dropMarker.addListener("dragend", () => {
          const pos = dropMarker.getPosition();
          if (pos) onDropChangeRef.current(Number(pos.lat().toFixed(6)), Number(pos.lng().toFixed(6)));
        });

        map.addListener("click", (e: google.maps.MapMouseEvent) => {
          if (!e.latLng) return;
          onDropChangeRef.current(Number(e.latLng.lat().toFixed(6)), Number(e.latLng.lng().toFixed(6)));
        });

        circleRef.current = new google.maps.Circle({
          map,
          center: storePos,
          radius: 3000,
          strokeColor: "#1C3A66",
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: "#1C3A66",
          fillOpacity: 0.08,
          clickable: false,
        });

        const PolylineCtor = (google.maps as unknown as { Polyline?: new (opts: Record<string, unknown>) => any }).Polyline;
        if (PolylineCtor) {
          lineRef.current = new PolylineCtor({
            map,
            path: [storePos, dropPos],
            strokeColor: "#1C3A66",
            strokeOpacity: 0.65,
            strokeWeight: 2,
            geodesic: true,
            clickable: false,
          });
        }
      } catch {
        if (active) setMapError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    init();

    return () => {
      active = false;
      storeMarkerRef.current?.setMap(null);
      dropMarkerRef.current?.setMap(null);
      circleRef.current?.setMap(null);
      lineRef.current?.setMap(null);
      mapRef.current = null;
    };
  }, [storeLat, storeLng, storeName]);

  // Sync map type
  React.useEffect(() => {
    if (!mapRef.current || typeof google === "undefined") return;
    mapRef.current.setMapTypeId(
      mapType === "hybrid" ? google.maps.MapTypeId.HYBRID : google.maps.MapTypeId.ROADMAP
    );
  }, [mapType]);

  // Sync drop pin, polyline, and serviceability circle
  React.useEffect(() => {
    if (!mapRef.current) return;
    const storePos = { lat: storeLat, lng: storeLng };
    const dropPos = { lat: dropLat, lng: dropLng };

    dropMarkerRef.current?.setPosition(dropPos);
    lineRef.current?.setPath([storePos, dropPos]);

    const color = serviceable === true ? "#16A34A" : serviceable === false ? "#DC2626" : "#1C3A66";
    const radiusMeters = Math.max(1000, Math.round((distanceKm ?? 3) * 1000));
    circleRef.current?.setOptions({
      center: storePos,
      radius: radiusMeters,
      strokeColor: color,
      fillColor: color,
      fillOpacity: serviceable === null ? 0.08 : 0.14,
    });
    lineRef.current?.setOptions({ strokeColor: color });
  }, [storeLat, storeLng, dropLat, dropLng, serviceable, distanceKm]);

  const recenter = () => {
    if (!mapRef.current) return;
    mapRef.current.panTo({ lat: storeLat, lng: storeLng });
    mapRef.current.setZoom(13);
  };

  if (mapError) {
    return (
      <div className="h-[240px] rounded-[12px] border border-border bg-gray-50 flex flex-col items-center justify-center gap-1.5 text-caption text-text-muted px-4 text-center">
        <MapPin className="h-5 w-5 text-text-muted" />
        <span>Interactive map unavailable (check Google Maps API key). You can still enter Drop Lat/Lng below.</span>
      </div>
    );
  }

  return (
    <div className="relative h-[260px] w-full rounded-[12px] border border-border overflow-hidden bg-[#f4f2ec]">
      <div ref={containerRef} className="w-full h-full" />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f4f2ec]/80">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      )}

      {/* Map controls */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMapType((t) => (t === "roadmap" ? "hybrid" : "roadmap"))}
          className="h-8 px-2.5 rounded-[8px] bg-surface/95 border border-border shadow-sm text-caption-bold text-text hover:bg-surface inline-flex items-center gap-1 cursor-pointer"
          title="Toggle map layer"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{mapType === "roadmap" ? "Satellite" : "Map"}</span>
        </button>
        <button
          type="button"
          onClick={recenter}
          className="h-8 w-8 rounded-[8px] bg-surface/95 border border-border shadow-sm text-text hover:bg-surface inline-flex items-center justify-center cursor-pointer"
          title="Center on store"
        >
          <Crosshair className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-2.5 left-2.5 rounded-[8px] bg-surface/95 border border-border px-2.5 py-1.5 shadow-sm flex items-center gap-3 text-[11px] text-text">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0F2340]" />
          Store
        </span>
        <span className="inline-flex items-center gap-1">
          <span className={cn("h-2.5 w-2.5 rounded-full", serviceable === false ? "bg-error" : "bg-success")} />
          Drop pin (click/drag)
        </span>
      </div>
    </div>
  );
}
