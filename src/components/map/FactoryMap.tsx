"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import { factorySites, factoryYear, type FactorySite } from "@/lib/factory-sites";
import { clientMeta } from "@/lib/sample-client";

const markerColor: Record<string, string> = {
  taipei: "#3ec6e0",
  suzhou: "#f0b429",
  bacninh: "#5dbe86",
  clark: "#6aa7ff",
  rayong: "#e08a5a",
};

const pillarColor = { e: "#3ddc97", s: "#6aa7ff", g: "#e2b15a" };

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#c5d3df]">
        <span>{label}</span>
        <span className="num text-[#dff6ff]">{value}</span>
      </div>
      <div className="mt-0.5 h-1 bg-[#2a3b4a]">
        <div className="h-full" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

function PlantReadout({ site }: { site: FactorySite }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#8fb8c9]">{site.role}</p>
          <p className="text-[15px] font-semibold text-white">{site.name}</p>
          <p className="text-[12px] text-[#b7c7d4]">
            {site.country} · {site.place}
          </p>
        </div>
        <div className="text-right">
          <p className="num text-[28px] leading-none text-[#7ee7f7]">{site.scores.overall}</p>
          <p className="text-[11px] text-[#8fb8c9]">綜合</p>
        </div>
      </div>
      <div className="mt-2 grid gap-1">
        <Meter label="環境" value={site.scores.e} color={pillarColor.e} />
        <Meter label="社會" value={site.scores.s} color={pillarColor.s} />
        <Meter label="治理" value={site.scores.g} color={pillarColor.g} />
      </div>
      <p className="mt-2 text-[11px] text-[#8fb8c9]">{site.staff}</p>
      <ul className="mt-1 grid gap-1">
        {site.metrics.map((metric) => (
          <li key={metric.label} className="flex items-baseline justify-between gap-2 text-[12px]">
            <span className="text-[#d5e1ea]">{metric.label}</span>
            <span className="num shrink-0 text-[#7ee7f7]">{metric.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FactoryMap() {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const selectedRef = useRef(factorySites[0].id);
  const [selectedId, setSelectedId] = useState(factorySites[0].id);
  const [anchor, setAnchor] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const selected = factorySites.find((site) => site.id === selectedId) ?? factorySites[0];
  selectedRef.current = selectedId;

  useEffect(() => {
    let alive = true;
    const node = mapNode.current;
    if (!node) return;

    (async () => {
      const leaflet = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (!alive || mapRef.current) return;
      const L = leaflet;
      leafletRef.current = L;
      const map = L.map(node, { zoomControl: true, attributionControl: true });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        attribution: "Tiles &copy; Esri",
        maxZoom: 16,
      }).addTo(map);
      map.fitBounds(
        L.latLngBounds(factorySites.map((site) => [site.lat, site.lng] as [number, number])),
        { padding: [64, 64] },
      );
      for (const site of factorySites) {
        const marker = L.marker([site.lat, site.lng], { icon: dotIcon(L, site.id, site.id === selectedRef.current) }).addTo(map);
        marker.on("click", () => setSelectedId(site.id));
        markersRef.current[site.id] = marker;
      }
      const sync = () => {
        const current = factorySites.find((site) => site.id === selectedRef.current) ?? factorySites[0];
        const point = map.latLngToContainerPoint([current.lat, current.lng]);
        const size = map.getSize();
        setAnchor({ x: point.x, y: point.y, w: size.x, h: size.y });
      };
      map.on("move zoom resize", sync);
      map.whenReady(() => {
        sync();
        map.invalidateSize();
      });
      mapRef.current = map;
    })();

    return () => {
      alive = false;
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current = {};
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    for (const site of factorySites) {
      markersRef.current[site.id]?.setIcon(dotIcon(L, site.id, site.id === selectedId));
    }
    const point = map.latLngToContainerPoint([selected.lat, selected.lng]);
    const size = map.getSize();
    setAnchor({ x: point.x, y: point.y, w: size.x, h: size.y });
  }, [selectedId, selected.lat, selected.lng]);

  const card = placeCard(anchor);

  return (
    <div className="factory-map flex h-screen min-h-0 w-full max-w-full flex-col overflow-hidden bg-[#12171c] text-[13px] text-[#d5e1ea]">
      <style>{`
        .factory-map .leaflet-container { background: #1a222b; font-family: inherit; }
        .factory-map .leaflet-bar { border: 0; box-shadow: none; }
        .factory-map .leaflet-bar a {
          background: #1b2833;
          color: #d5e4ef;
          border: 1px solid #31485a;
          width: 30px;
          height: 30px;
          line-height: 28px;
        }
        .factory-map .leaflet-bar a:hover { background: #243848; }
        .factory-map .leaflet-control-attribution {
          background: rgba(18, 23, 28, 0.72);
          color: #8ea0ae;
        }
        .factory-map .leaflet-control-attribution a { color: #8fb8c9; }
        .factory-dot { background: transparent; border: 0; }
      `}</style>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#1e3c4c] bg-[#102833] px-3 py-2 text-white">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#3ec6e0] shadow-[0_0_8px_#3ec6e0]" aria-hidden />
          <h1 className="text-[15px] font-semibold tracking-wide">廠區 ESG 地圖儀表板</h1>
          <span className="border border-[#3ec6e0]/50 px-1.5 py-0.5 text-[12px] text-[#9ee7f5]">示範</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
          <p className="text-[#c5d7e2]">
            {clientMeta.name}
            <span className="mx-2 text-[#5e7c8c]">·</span>
            總部台北
            <span className="mx-2 text-[#5e7c8c]">·</span>
            <span className="num text-[#7ee7f7]">{factoryYear}</span>
          </p>
          <Link href="/" className="text-[#9ee7f5] underline">
            回首頁
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap gap-1 border-b border-[#243644] bg-[#162029] px-2 py-1.5">
        {factorySites.map((site) => {
          const on = site.id === selected.id;
          return (
            <button
              key={site.id}
              type="button"
              aria-pressed={on}
              onClick={() => setSelectedId(site.id)}
              className={`border px-2 py-1 text-[12px] ${
                on ? "border-[#3ec6e0] bg-[#123844] text-white" : "border-[#314556] bg-[#1b2833] text-[#c5d3df] hover:border-[#3ec6e0]"
              }`}
            >
              <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: markerColor[site.id] }} />
              {site.name}
              <span className="num ml-1 text-[#7ee7f7]">{site.scores.overall}</span>
            </button>
          );
        })}
      </div>

      <div className="relative min-h-0 flex-1">
        <div ref={mapNode} className="absolute inset-0" />
        {card && anchor ? (
          <svg className="pointer-events-none absolute inset-0 z-[500] hidden md:block" aria-hidden>
            <line x1={anchor.x} y1={anchor.y} x2={card.lineX} y2={card.lineY} stroke="#3ec6e0" strokeWidth="6" strokeOpacity="0.35" />
            <line x1={anchor.x} y1={anchor.y} x2={card.lineX} y2={card.lineY} stroke="#3ec6e0" strokeWidth="2" />
          </svg>
        ) : null}
        {card ? (
          <article
            className="absolute z-[600] hidden w-[280px] border border-[#2f8fa8] bg-[#172430]/95 p-3 shadow-[0_10px_28px_rgba(0,0,0,0.35)] md:block"
            style={{ left: card.left, top: card.top }}
          >
            <PlantReadout site={selected} />
          </article>
        ) : null}
      </div>

      <section className="border-t border-[#2f8fa8] bg-[#172430] px-3 py-2 md:hidden">
        <PlantReadout site={selected} />
      </section>
    </div>
  );
}

function dotIcon(L: typeof import("leaflet"), id: string, active: boolean) {
  const color = markerColor[id] ?? "#3ec6e0";
  const size = active ? 18 : 12;
  return L.divIcon({
    className: "factory-dot",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:999px;background:${color};border:2px solid #fff;box-shadow:0 0 0 ${active ? 6 : 3}px ${color}55,0 0 14px ${color}"></span>`,
  });
}

function placeCard(anchor: { x: number; y: number; w: number; h: number } | null) {
  if (!anchor) return null;
  const width = 280;
  const height = 230;
  const gap = 64;
  let left = anchor.x - gap - width;
  let lineX = left + width;
  if (left < 12) {
    left = Math.min(anchor.x + gap, anchor.w - width - 12);
    lineX = left;
  }
  let top = anchor.y - Math.round(height * 0.62);
  top = Math.max(12, Math.min(top, Math.max(12, anchor.h - height - 12)));
  const lineY = Math.max(top + 24, Math.min(anchor.y, top + height - 20));
  return { left, top, lineX, lineY };
}
