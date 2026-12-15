"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker, TileLayer } from "leaflet";
import { factorySites, factoryYear, type FactorySite, type ScoreItem } from "@/lib/factory-sites";
import { clientMeta } from "@/lib/sample-client";

const markerColor: Record<string, string> = {
  taipei: "#3ec6e0",
  suzhou: "#f0b429",
  bacninh: "#5dbe86",
  clark: "#6aa7ff",
  rayong: "#e08a5a",
};

const pillarColor = { e: "#3ddc97", s: "#6aa7ff", g: "#e2b15a" };

const basemaps = [
  {
    id: "dark",
    name: "深色",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    subdomains: "abc",
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
    dark: true,
  },
  {
    id: "streets",
    name: "街道",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    subdomains: "abc",
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
    dark: false,
  },
  {
    id: "topo",
    name: "地形",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    subdomains: "abc",
    maxZoom: 17,
    attribution: "Map data &copy; OpenStreetMap, SRTM | Style &copy; OpenTopoMap",
    dark: false,
  },
  {
    id: "cycle",
    name: "單車",
    url: "https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png",
    subdomains: "abc",
    maxZoom: 20,
    attribution: "&copy; OpenStreetMap &copy; CyclOSM",
    dark: false,
  },
] as const;

type BasemapId = (typeof basemaps)[number]["id"];

function parseLeading(value: string) {
  const match = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(value);
  if (!match) return null;
  return {
    num: Number(match[1]),
    suffix: match[2],
    digits: (match[1].split(".")[1] ?? "").length,
  };
}

function useCount(target: number, play: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!play || reduce) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const duration = 780;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setValue(target * eased);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    setValue(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, play]);
  return value;
}

function Tick({ value, play }: { value: string; play: boolean }) {
  const parsed = parseLeading(value);
  const current = useCount(parsed?.num ?? 0, play && parsed !== null);
  if (!parsed) return <span className="num">{value}</span>;
  const shown = parsed.digits ? current.toFixed(parsed.digits) : String(Math.round(current));
  return (
    <span className="num">
      {shown}
      {parsed.suffix}
    </span>
  );
}

function CountNum({ value, play }: { value: number; play: boolean }) {
  const shown = useCount(value, play);
  return <span className="num">{Math.round(shown).toLocaleString("zh-TW")}</span>;
}

function averageScore(key: "overall" | "e" | "s" | "g") {
  const total = factorySites.reduce((sum, site) => sum + site.scores[key], 0);
  return Math.round(total / factorySites.length);
}

function staffTotal() {
  return factorySites.reduce((sum, site) => sum + Number(site.staff.replace(/[^\d]/g, "")), 0);
}

function GroupStats({
  selectedId,
  play,
  onSelect,
  onClose,
}: {
  selectedId: string | null;
  play: boolean;
  onSelect: (id: string) => void;
  onClose?: () => void;
}) {
  const ranked = [...factorySites].sort((a, b) => b.scores.overall - a.scores.overall);
  const countries = new Set(factorySites.map((site) => site.country)).size;
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] text-[#8fb8c9]">
            {factoryYear} · 示範
          </p>
          <h2 className="text-[15px] font-semibold text-white">集團統計</h2>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} className="border border-[#314556] px-1.5 text-[12px] text-[#c5d3df] hover:border-[#3ec6e0]">
            關閉
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="border border-[#243644] bg-[#172430] px-2 py-1.5">
          <p className="text-[11px] text-[#8fb8c9]">廠區</p>
          <p className="num text-[22px] leading-none text-[#7ee7f7]">
            <CountNum value={factorySites.length} play={play} />
          </p>
        </div>
        <div className="border border-[#243644] bg-[#172430] px-2 py-1.5">
          <p className="text-[11px] text-[#8fb8c9]">國家</p>
          <p className="num text-[22px] leading-none text-[#7ee7f7]">
            <CountNum value={countries} play={play} />
          </p>
        </div>
        <div className="border border-[#243644] bg-[#172430] px-2 py-1.5">
          <p className="text-[11px] text-[#8fb8c9]">人員</p>
          <p className="num text-[22px] leading-none text-[#7ee7f7]">
            <CountNum value={staffTotal()} play={play} />
          </p>
        </div>
        <div className="border border-[#243644] bg-[#172430] px-2 py-1.5">
          <p className="text-[11px] text-[#8fb8c9]">綜合均分</p>
          <p className="num text-[22px] leading-none text-[#7ee7f7]">
            <CountNum value={averageScore("overall")} play={play} />
          </p>
        </div>
      </div>
      <div className="grid gap-1">
        <Meter label="環境" value={averageScore("e")} color={pillarColor.e} play={play} />
        <Meter label="社會" value={averageScore("s")} color={pillarColor.s} play={play} />
        <Meter label="治理" value={averageScore("g")} color={pillarColor.g} play={play} />
      </div>
      <div>
        <p className="mb-1 text-[11px] text-[#8fb8c9]">各廠綜合</p>
        <ul className="grid gap-1">
          {ranked.map((site) => {
            const on = site.id === selectedId;
            return (
              <li key={site.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onSelect(site.id)}
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border px-2 py-1 text-left text-[12px] ${
                    on ? "border-[#3ec6e0] bg-[#123844] text-white" : "border-[#243644] bg-[#172430] text-[#d5e1ea] hover:border-[#3ec6e0]"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: markerColor[site.id] }} />
                  <span className="truncate">{site.name}</span>
                  <span className="num text-[#7ee7f7]">{site.scores.overall}</span>
                </button>
                <div className="mt-0.5 h-1 bg-[#2a3b4a]">
                  <div className="h-full" style={{ width: `${site.scores.overall}%`, background: markerColor[site.id] }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Meter({ label, value, color, play }: { label: string; value: number; color: string; play: boolean }) {
  const shown = useCount(value, play);
  const width = Math.max(0, Math.min(100, shown));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#c5d3df]">
        <span>{label}</span>
        <span className="num text-[#dff6ff]">{Math.round(shown)}</span>
      </div>
      <div className="mt-0.5 h-1 bg-[#2a3b4a]">
        <div className="h-full transition-[width] duration-150" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  );
}

function PlantReadout({
  site,
  play,
  onClose,
  onOpenDetail,
}: {
  site: FactorySite;
  play: boolean;
  onClose: () => void;
  onOpenDetail: () => void;
}) {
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
        <div className="flex items-start gap-2">
          <div className="text-right">
            <p className="num text-[28px] leading-none text-[#7ee7f7]">
              <Tick value={String(site.scores.overall)} play={play} />
            </p>
            <p className="text-[11px] text-[#8fb8c9]">綜合</p>
          </div>
          <button type="button" onClick={onClose} className="border border-[#314556] px-1.5 text-[12px] text-[#c5d3df] hover:border-[#3ec6e0]" aria-label="關閉資料卡">
            關閉
          </button>
        </div>
      </div>
      <div className="mt-2 grid gap-1">
        <Meter label="環境" value={site.scores.e} color={pillarColor.e} play={play} />
        <Meter label="社會" value={site.scores.s} color={pillarColor.s} play={play} />
        <Meter label="治理" value={site.scores.g} color={pillarColor.g} play={play} />
      </div>
      <p className="mt-2 text-[11px] text-[#8fb8c9]">{site.staff}</p>
      <ul className="mt-1 grid gap-1">
        {site.metrics.map((metric) => (
          <li key={metric.label} className="flex items-baseline justify-between gap-2 text-[12px]">
            <span className="text-[#d5e1ea]">{metric.label}</span>
            <span className="shrink-0 text-[#7ee7f7]">
              <Tick value={metric.value} play={play} />
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onOpenDetail} className="mt-2 w-full border border-[#3ec6e0] bg-[#123844] px-2 py-1 text-[12px] text-[#9ee7f5] hover:bg-[#18485a]">
        完整分數
      </button>
    </div>
  );
}

function ScoreRows({ items, play }: { items: ScoreItem[]; play: boolean }) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item.name} className="grid grid-cols-[minmax(0,1fr)_auto_3.5rem] items-baseline gap-x-3 gap-y-1">
          <span className="text-[13px] text-white">{item.name}</span>
          <span className="text-right text-[12px] text-[#d5e1ea]">
            <Tick value={item.value} play={play} />
          </span>
          <span className="text-right text-[13px] text-[#7ee7f7]">
            <Tick value={String(item.score)} play={play} />
          </span>
          <span className="col-span-2 text-[11px] text-[#8fb8c9]">{item.note}</span>
          <span />
          <div className="col-span-3 h-1 bg-[#2a3b4a]">
            <ScoreBar score={item.score} play={play} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function ScoreBar({ score, play }: { score: number; play: boolean }) {
  const shown = useCount(score, play);
  return <div className="h-full bg-[#3ec6e0]" style={{ width: `${Math.max(0, Math.min(100, shown))}%` }} />;
}

function DetailWindow({ site, play, onClose }: { site: FactorySite; play: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, [site.id]);
  const groups = [
    { key: "e", title: "環境", items: site.details.e },
    { key: "s", title: "社會", items: site.details.s },
    { key: "g", title: "治理", items: site.details.g },
  ] as const;
  return (
    <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/55 p-3 sm:items-center" role="presentation" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="plant-detail-title"
        className="detail-in max-h-[86vh] w-full max-w-2xl overflow-y-auto border border-[#2f8fa8] bg-[#121a22] p-4 text-[#d5e1ea] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#8fb8c9]">
              {site.role} · {factoryYear} · 示範讀數
            </p>
            <h2 id="plant-detail-title" className="text-[18px] font-semibold text-white">
              {site.name} 項目分數
            </h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="border border-[#314556] px-2 py-1 text-[12px] text-[#c5d3df] hover:border-[#3ec6e0]">
            關閉
          </button>
        </div>
        <div className="mt-3 grid gap-4">
          {groups.map((group) => (
            <div key={group.key}>
              <h3 className="mb-2 text-[13px] font-semibold" style={{ color: pillarColor[group.key] }}>
                {group.title}
              </h3>
              <ScoreRows items={group.items} play={play} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function FactoryMap() {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const tileRef = useRef<TileLayer | null>(null);
  const tileKeyRef = useRef("");
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<{ id: string; phase: "in" | "out" } | null>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [basemapId, setBasemapId] = useState<BasemapId>("dark");
  const [detailOpen, setDetailOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const basemap = basemaps.find((item) => item.id === basemapId) ?? basemaps[0];
  const panelSite = factorySites.find((site) => site.id === panel?.id) ?? null;
  selectedRef.current = selectedId;

  useEffect(() => {
    if (selectedId) {
      setPanel({ id: selectedId, phase: "in" });
      return;
    }
    setPanel((current) => (current ? { id: current.id, phase: "out" } : current));
    const timer = window.setTimeout(() => setPanel(null), 220);
    return () => window.clearTimeout(timer);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) setDetailOpen(false);
  }, [selectedId]);

  useEffect(() => {
    if (!panel) setAnchor(null);
  }, [panel]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (detailOpen) {
        setDetailOpen(false);
        return;
      }
      setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailOpen]);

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
      map.fitBounds(
        L.latLngBounds(factorySites.map((site) => [site.lat, site.lng] as [number, number])),
        { padding: [64, 64] },
      );
      for (const site of factorySites) {
        const marker = L.marker([site.lat, site.lng], { icon: dotIcon(L, site.id, false) }).addTo(map);
        marker.on("click", (event) => {
          L.DomEvent.stopPropagation(event);
          setSelectedId(site.id);
        });
        markersRef.current[site.id] = marker;
      }
      map.on("click", () => setSelectedId(null));
      const sync = () => {
        const currentId = selectedRef.current;
        const current = factorySites.find((site) => site.id === currentId);
        if (!current) return;
        const point = map.latLngToContainerPoint([current.lat, current.lng]);
        const size = map.getSize();
        setAnchor({ x: point.x, y: point.y, w: size.x, h: size.y });
      };
      map.on("move zoom resize", sync);
      map.whenReady(() => {
        map.invalidateSize();
        sync();
      });
      mapRef.current = map;
      setMapReady(true);
    })();

    return () => {
      alive = false;
      mapRef.current?.remove();
      mapRef.current = null;
      tileRef.current = null;
      tileKeyRef.current = "";
      markersRef.current = {};
      leafletRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;
    const key = `${basemap.url}|${basemap.maxZoom}`;
    if (tileRef.current && tileKeyRef.current === key) return;
    tileRef.current?.remove();
    const layer = L.tileLayer(basemap.url, {
      attribution: basemap.attribution,
      maxZoom: basemap.maxZoom,
      subdomains: basemap.subdomains,
    });
    layer.addTo(map);
    map.setMaxZoom(basemap.maxZoom);
    tileRef.current = layer;
    tileKeyRef.current = key;
  }, [basemap, mapReady]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    for (const site of factorySites) {
      markersRef.current[site.id]?.setIcon(dotIcon(L, site.id, site.id === selectedId));
    }
    const current = factorySites.find((site) => site.id === selectedId);
    if (!current) return;
    const point = map.latLngToContainerPoint([current.lat, current.lng]);
    const size = map.getSize();
    setAnchor({ x: point.x, y: point.y, w: size.x, h: size.y });
  }, [selectedId]);

  const card = panel && anchor ? placeCard(anchor) : null;
  const play = panel?.phase === "in";

  function chooseSite(id: string) {
    setSelectedId((current) => (current === id ? null : id));
  }

  return (
    <div className={`factory-map flex h-screen min-h-0 w-full max-w-full flex-col overflow-hidden bg-[#12171c] text-[13px] text-[#d5e1ea] ${basemap.dark ? "basemap-dark" : ""}`}>
      <style>{`
        .factory-map .leaflet-container { background: #1a222b; font-family: inherit; }
        .factory-map:not(.basemap-dark) .leaflet-container { background: #d5dde4; }
        .factory-map.basemap-dark .leaflet-tile-pane {
          filter: invert(1) hue-rotate(180deg) brightness(0.82) contrast(1.12) saturate(0.15);
        }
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
          max-width: 50vw;
        }
        .factory-map .leaflet-control-attribution a { color: #8fb8c9; }
        .factory-dot { background: transparent; border: 0; }
        .factory-dot-active .dot-core { animation: dot-pulse 1.6s ease-in-out infinite; }
        @keyframes dot-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.16); }
        }
        .card-in { animation: card-in 280ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .card-out { animation: card-out 200ms ease-in both; }
        .sheet-in { animation: sheet-in 280ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .sheet-out { animation: sheet-out 200ms ease-in both; }
        .detail-in { animation: card-in 240ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        @keyframes card-in {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: none; }
        }
        @keyframes card-out {
          from { opacity: 1; transform: none; }
          to { opacity: 0; transform: translateY(8px) scale(0.98); }
        }
        @keyframes sheet-in {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes sheet-out {
          from { opacity: 1; transform: none; }
          to { opacity: 0; transform: translateY(16px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .card-in, .card-out, .sheet-in, .sheet-out, .detail-in, .factory-dot-active .dot-core {
            animation: none;
          }
        }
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

      <div className="flex flex-wrap items-center gap-1 border-b border-[#243644] bg-[#162029] px-2 py-1.5">
        {factorySites.map((site) => {
          const on = site.id === selectedId;
          return (
            <button
              key={site.id}
              type="button"
              aria-pressed={on}
              onClick={() => chooseSite(site.id)}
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
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button
            type="button"
            className="border border-[#3ec6e0] bg-[#123844] px-2 py-1 text-[12px] text-[#9ee7f5] md:hidden"
            onClick={() => setStatsOpen(true)}
          >
            統計
          </button>
          <span className="px-1 text-[11px] text-[#8fb8c9]">底圖</span>
          {basemaps.map((item) => {
            const on = item.id === basemapId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() => setBasemapId(item.id)}
                className={`border px-2 py-1 text-[12px] ${
                  on ? "border-[#3ec6e0] bg-[#123844] text-white" : "border-[#314556] bg-[#1b2833] text-[#c5d3df] hover:border-[#3ec6e0]"
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
      <div className="relative min-h-0 min-w-0 flex-1">
        <div ref={mapNode} className="absolute inset-0" />
        {card && anchor && panel ? (
          <svg className={`pointer-events-none absolute inset-0 z-[500] hidden md:block ${panel.phase === "in" ? "card-in" : "card-out"}`} aria-hidden>
            <line x1={anchor.x} y1={anchor.y} x2={card.lineX} y2={card.lineY} stroke="#3ec6e0" strokeWidth="6" strokeOpacity="0.35" />
            <line x1={anchor.x} y1={anchor.y} x2={card.lineX} y2={card.lineY} stroke="#3ec6e0" strokeWidth="2" />
          </svg>
        ) : null}
        {card && panel && panelSite ? (
          <article
            key={panel.id}
            className={`absolute z-[600] hidden w-[300px] border border-[#2f8fa8] bg-[#172430]/95 p-3 shadow-[0_10px_28px_rgba(0,0,0,0.35)] md:block ${
              panel.phase === "in" ? "card-in" : "card-out"
            }`}
            style={{ left: card.left, top: card.top }}
          >
            <PlantReadout site={panelSite} play={play} onClose={() => setSelectedId(null)} onOpenDetail={() => setDetailOpen(true)} />
          </article>
        ) : null}
      </div>
      <aside className="hidden w-[280px] shrink-0 border-l border-[#1e3c4c] bg-[#101920] md:block">
        <GroupStats selectedId={selectedId} play onSelect={chooseSite} />
      </aside>
      </div>
      {statsOpen ? (
        <div className="fixed inset-0 z-[1200] bg-black/55 md:hidden" role="presentation" onClick={() => setStatsOpen(false)}>
          <aside className="detail-in absolute inset-y-0 right-0 w-[min(100%,320px)] border-l border-[#2f8fa8] bg-[#101920]" onClick={(event) => event.stopPropagation()}>
            <GroupStats selectedId={selectedId} play={statsOpen} onSelect={chooseSite} onClose={() => setStatsOpen(false)} />
          </aside>
        </div>
      ) : null}

      {panel && panelSite ? (
        <section className={`max-h-[46vh] overflow-y-auto border-t border-[#2f8fa8] bg-[#172430] px-3 py-2 md:hidden ${panel.phase === "in" ? "sheet-in" : "sheet-out"}`}>
          <PlantReadout site={panelSite} play={play} onClose={() => setSelectedId(null)} onOpenDetail={() => setDetailOpen(true)} />
        </section>
      ) : null}
      {detailOpen && panelSite ? <DetailWindow site={panelSite} play={detailOpen} onClose={() => setDetailOpen(false)} /> : null}
    </div>
  );
}

function dotIcon(L: typeof import("leaflet"), id: string, active: boolean) {
  const color = markerColor[id] ?? "#3ec6e0";
  const size = active ? 18 : 12;
  return L.divIcon({
    className: active ? "factory-dot factory-dot-active" : "factory-dot",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span class="dot-core" style="display:block;width:${size}px;height:${size}px;border-radius:999px;background:${color};border:2px solid #fff;box-shadow:0 0 0 ${active ? 6 : 3}px ${color}55,0 0 14px ${color}"></span>`,
  });
}

function placeCard(anchor: { x: number; y: number; w: number; h: number }) {
  const width = 300;
  const height = 292;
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
