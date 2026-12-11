"use client";

import * as React from "react";
import { Crosshair, Layers, Loader2, MapPin } from "lucide-react";
import { loadGoogleMapsScript } from "@/lib/maps/google-maps-loader";
import { cn } from "@/lib/utils/cn";

/**
 * Google map for HQ Delivery, built on the same loader and pin styling as the store maps
 * (`HyperlocalServiceabilityMap`, store location card). It draws stores with their delivery
 * rings, rider dots, drop pins and rider → drop routes, and fits itself to what it shows.
 */

export type FleetMapTone = "brand" | "success" | "warning" | "error" | "muted";

export interface FleetMapStore {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** Concentric rings, innermost first, in km (fee bands or a single delivery radius). */
  rings?: Array<{ km: number; color?: string }>;
  emphasis?: boolean;
}

export interface FleetMapPin {
  id: string;
  kind: "rider" | "drop";
  lat: number;
  lng: number;
  tone: FleetMapTone;
  title: string;
  onClick?: () => void;
}

export interface FleetMapRoute {
  id: string;
  path: Array<{ lat: number; lng: number }>;
  tone: FleetMapTone;
  dashed?: boolean;
}

/** Design-token colours (globals.css); Google overlays need literal hex. */
const TONE_HEX: Record<FleetMapTone, string> = {
  brand: "#1C3A66",
  success: "#1F7A4D",
  warning: "#C27A0E",
  error: "#C0352B",
  muted: "#8A96A8",
};

/** Ring colours matching the band dots used across the zones screens. */
export const RING_HEX = ["#1C3A66", "#566F2C", "#6B4430", "#22629E", "#9A5B00", "#55647A"];

function svgIcon(svg: string, w: number, h: number, ax: number, ay: number): google.maps.Icon {
  return {
    url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg),
    scaledSize: new google.maps.Size(w, h),
    anchor: new google.maps.Point(ax, ay),
  };
}

function pinSvg(fill: string, size: "lg" | "sm") {
  const s = size === "lg" ? { w: 28, h: 36 } : { w: 20, h: 26 };
  return svgIcon(
    `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path fill-rule="evenodd" clip-rule="evenodd" d="M14 0C6.26801 0 0 6.26801 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.26801 21.732 0 14 0ZM14 19.25C16.8995 19.25 19.25 16.8995 19.25 14C19.25 11.1005 16.8995 8.75 14 8.75C11.1005 8.75 8.75 11.1005 8.75 14C8.75 16.8995 11.1005 19.25 14 19.25Z" fill="${fill}"/>
      <circle cx="14" cy="14" r="5" fill="#FFFFFF"/>
    </svg>`,
    s.w,
    s.h,
    s.w / 2,
    s.h,
  );
}

function riderSvg(fill: string) {
  return svgIcon(
    `<svg width="22" height="22" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="10" fill="${fill}" fill-opacity="0.22"/>
      <circle cx="11" cy="11" r="6.5" fill="${fill}" stroke="#FFFFFF" stroke-width="2.5"/>
    </svg>`,
    22,
    22,
    11,
    11,
  );
}

interface FleetMapProps {
  stores: FleetMapStore[];
  pins?: FleetMapPin[];
  routes?: FleetMapRoute[];
  /** Change this to re-fit the viewport (e.g. a city switch); data refreshes keep the user's pan/zoom. */
  fitKey?: string;
  height?: number;
  legend?: React.ReactNode;
  className?: string;
}

export function FleetMap({ stores, pins = [], routes = [], fitKey = "", height = 300, legend, className }: FleetMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<google.maps.Map | null>(null);
  const overlaysRef = React.useRef<Array<{ setMap: (m: google.maps.Map | null) => void }>>([]);
  const fittedRef = React.useRef<string | null>(null);
  const [ready, setReady] = React.useState(false);
  const [mapError, setMapError] = React.useState(false);
  const [mapType, setMapType] = React.useState<"roadmap" | "hybrid">("roadmap");

  React.useEffect(() => {
    let active = true;
    loadGoogleMapsScript()
      .then((g) => {
        if (!active || !containerRef.current) return;
        mapRef.current = new g.maps.Map(containerRef.current, {
          center: { lat: 12.9716, lng: 77.5946 },
          zoom: 12,
          mapTypeId: g.maps.MapTypeId.ROADMAP,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
          styles: [{ featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] }],
        });
        setReady(true);
      })
      .catch(() => active && setMapError(true));
    return () => {
      active = false;
      overlaysRef.current.forEach((o) => o.setMap(null));
      overlaysRef.current = [];
      mapRef.current = null;
    };
  }, []);

  const fit = React.useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    let n = 0;
    for (const s of stores) {
      const outer = Math.max(0, ...(s.rings ?? []).map((r) => r.km));
      if (outer > 0) {
        const c = new google.maps.Circle({ center: { lat: s.lat, lng: s.lng }, radius: outer * 1000 });
        const b = c.getBounds();
        if (b) bounds.union(b);
      } else bounds.extend({ lat: s.lat, lng: s.lng });
      n++;
    }
    for (const p of pins) {
      bounds.extend({ lat: p.lat, lng: p.lng });
      n++;
    }
    if (n === 0) return;
    if (n === 1 && stores.length + pins.length === 1 && !(stores[0]?.rings ?? []).length) {
      map.setCenter(bounds.getCenter());
      map.setZoom(14);
    } else {
      map.fitBounds(bounds, 32);
    }
  }, [stores, pins]);

  // Redraw overlays whenever the data changes.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    overlaysRef.current.forEach((o) => o.setMap(null));
    const next: Array<{ setMap: (m: google.maps.Map | null) => void }> = [];

    for (const s of stores) {
      const rings = [...(s.rings ?? [])].sort((a, b) => b.km - a.km);
      rings.forEach((r, i) => {
        const color = r.color ?? TONE_HEX.brand;
        next.push(
          new google.maps.Circle({
            map,
            center: { lat: s.lat, lng: s.lng },
            radius: r.km * 1000,
            strokeColor: color,
            strokeOpacity: 0.85,
            strokeWeight: s.emphasis ? 2 : 1.5,
            fillColor: color,
            fillOpacity: i === rings.length - 1 ? 0.1 : 0.04,
            clickable: false,
          }),
        );
      });
      next.push(
        new google.maps.Marker({
          map,
          position: { lat: s.lat, lng: s.lng },
          icon: pinSvg("#0F2340", "lg"),
          title: s.name,
          zIndex: 5,
        }),
      );
    }

    for (const r of routes) {
      const dash = { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 2.5 };
      next.push(
        new google.maps.Polyline({
          map,
          path: r.path,
          geodesic: true,
          clickable: false,
          strokeColor: TONE_HEX[r.tone],
          strokeOpacity: r.dashed ? 0 : 0.75,
          strokeWeight: 2.5,
          icons: r.dashed ? [{ icon: dash, offset: "0", repeat: "10px" }] : undefined,
        }),
      );
    }

    for (const p of pins) {
      const marker = new google.maps.Marker({
        map,
        position: { lat: p.lat, lng: p.lng },
        icon: p.kind === "rider" ? riderSvg(TONE_HEX[p.tone]) : pinSvg(TONE_HEX[p.tone], "sm"),
        title: p.title,
        zIndex: p.kind === "rider" ? 8 : 6,
        cursor: p.onClick ? "pointer" : undefined,
      });
      if (p.onClick) marker.addListener("click", p.onClick);
      next.push(marker);
    }

    overlaysRef.current = next;
    if (fittedRef.current !== fitKey) {
      fittedRef.current = fitKey;
      fit();
    }
  }, [ready, stores, pins, routes, fitKey, fit]);

  React.useEffect(() => {
    if (!ready || !mapRef.current) return;
    mapRef.current.setMapTypeId(mapType === "hybrid" ? google.maps.MapTypeId.HYBRID : google.maps.MapTypeId.ROADMAP);
  }, [ready, mapType]);

  if (mapError) {
    return (
      <div
        className={cn(
          "flex w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border border-border bg-background-subtle px-4 text-center text-caption text-text-muted",
          className,
        )}
        style={{ height }}
      >
        <MapPin className="h-5 w-5 text-text-muted" />
        <span>Map unavailable. Check the Google Maps API key in Settings → Integrations.</span>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full overflow-hidden rounded-[12px] border border-border bg-[#f4f2ec]", className)} style={{ height }}>
      <div ref={containerRef} className="h-full w-full" />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f4f2ec]/80">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      )}

      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMapType((t) => (t === "roadmap" ? "hybrid" : "roadmap"))}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-border bg-surface/95 px-2.5 text-caption-bold text-text shadow-sm hover:bg-surface"
          title="Toggle map layer"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{mapType === "roadmap" ? "Satellite" : "Map"}</span>
        </button>
        <button
          type="button"
          onClick={fit}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface/95 text-text shadow-sm hover:bg-surface"
          title="Fit everything in view"
          aria-label="Fit everything in view"
        >
          <Crosshair className="h-3.5 w-3.5" />
        </button>
      </div>

      {legend && (
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-3 rounded-[8px] border border-border bg-surface/95 px-2.5 py-1.5 text-[11px] text-text shadow-sm">
          {legend}
        </div>
      )}
    </div>
  );
}

export function LegendDot({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={cn("h-2.5 w-2.5 rounded-full", ring && "border-2 bg-transparent")}
        style={ring ? { borderColor: color } : { backgroundColor: color }}
      />
      {label}
    </span>
  );
}

export { TONE_HEX };
