"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker, TileLayer } from "leaflet";
import { factorySites, factoryYear, type FactorySite, type ScoreItem } from "@/lib/factory-sites";
import { clientMeta } from "@/lib/sample-client";

const markerColor: Record<string, string> = {
  taipei: "#1d4e89",
  suzhou: "#8d4a6b",
  bacninh: "#2f7d4a",
  clark: "#3d6fd8",
  rayong: "#5c6f8a",
};

const pillarColor = { e: "#1f4a3a", s: "#003399", g: "#5a7084" };

const mapTitle = `${clientMeta.name}ESG永續地圖`;

const basemaps = [
  {
    id: "light",
    name: "淺色",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    maxZoom: 16,
    attribution: "Tiles &copy; Esri",
    dark: false,
  },
  {
    id: "dark",
    name: "深色",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    maxZoom: 16,
    attribution: "Tiles &copy; Esri",
    dark: true,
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

function Donut({
  pct,
  color,
  play,
  size,
  digits,
  label,
  center,
  restColor = "#c5d3df",
}: {
  pct: number;
  color: string;
  play: boolean;
  size: number;
  digits: number;
  label: string;
  center?: string;
  restColor?: string;
}) {
  const shown = useCount(pct, play);
  const stroke = size >= 84 ? 9 : size >= 64 ? 8 : 7;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, shown));
  const gap = clamped > 1.5 && clamped < 98.5 ? Math.min(3, length * 0.02) : 0;
  const main = Math.max(0, (clamped / 100) * length - gap);
  const rest = Math.max(0, ((100 - clamped) / 100) * length - gap);
  const mid = size / 2;
  const text = center ?? (digits ? shown.toFixed(digits) : String(Math.round(shown)));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <g transform={`rotate(-90 ${mid} ${mid})`}>
          <circle cx={mid} cy={mid} r={radius} fill="none" stroke={restColor} strokeWidth={stroke} strokeDasharray={`${rest} ${length}`} strokeDashoffset={-(main + gap)} />
          <circle cx={mid} cy={mid} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeDasharray={`${main} ${length}`} />
        </g>
      </svg>
      <span
        className="num pointer-events-none absolute inset-0 flex items-center justify-center text-[#003399]"
        style={{ fontSize: size >= 84 ? 16 : size >= 64 ? 13 : 11 }}
      >
        {text}
      </span>
    </div>
  );
}

function PillarRings({
  scores,
  play,
  size = 64,
}: {
  scores: { label: string; value: number; color: string }[];
  play: boolean;
  size?: number;
}) {
  return (
    <div className={`grid gap-1 ${scores.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
      {scores.map((item) => (
        <div key={item.label} className="flex flex-col items-center">
          <Donut pct={item.value} color={item.color} play={play} size={size} digits={0} label={`${item.label}分數 ${item.value}`} restColor="#d5e1eb" />
          <p className="mt-0.5 text-[11px] text-[#5a6d7e]">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

function pillarScores(scores: FactorySite["scores"]) {
  return [
    { label: "環境", value: scores.e, color: pillarColor.e },
    { label: "社會", value: scores.s, color: pillarColor.s },
    { label: "治理", value: scores.g, color: pillarColor.g },
  ];
}

function pairLabels(name: string) {
  if (name.includes("女性")) return { main: "女性", rest: "男性" };
  if (name.includes("本地")) return { main: "本地", rest: "其他" };
  if (name.includes("再生")) return { main: "再生能源", rest: "其他電力" };
  if (name.includes("回收")) return { main: "回收", rest: "未回收" };
  if (name.includes("流動")) return { main: "離職", rest: "留任" };
  if (name.includes("評鑑") || name.includes("覆蓋")) return { main: "已評鑑", rest: "未評鑑" };
  if (name.includes("在地")) return { main: "在地", rest: "其他採購" };
  if (name.includes("出席")) return { main: "出席", rest: "缺席" };
  if (name.includes("獨立")) return { main: "獨立董事", rest: "其他董事" };
  if (name.includes("訓練") || name.includes("完成")) return { main: "完成", rest: "未完成" };
  return { main: "占比", rest: "其餘" };
}

function ringRead(item: ScoreItem) {
  const ratio = /^(\d+)\s*\/\s*(\d+)/.exec(item.value.trim());
  if (ratio) {
    const part = Number(ratio[1]);
    const whole = Number(ratio[2]);
    const pair = pairLabels(item.name);
    return {
      pct: whole ? (part / whole) * 100 : 0,
      digits: 0,
      kind: "占比" as const,
      ...pair,
      center: `${part}/${whole}`,
      restText: String(whole - part),
    };
  }
  const share = /(\d+(?:\.\d+)?)%/.exec(item.value);
  if (share) {
    const digits = (share[1].split(".")[1] ?? "").length;
    return { pct: Number(share[1]), digits, kind: "占比" as const, ...pairLabels(item.name), center: undefined, restText: undefined as string | undefined };
  }
  return { pct: item.score, digits: 0, kind: "分數" as const, main: "分數", rest: "", center: undefined, restText: undefined as string | undefined };
}

function formatShare(value: number, digits: number) {
  return digits ? value.toFixed(digits) : String(Math.round(value));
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
          <p className="text-[11px] text-[#5a6d7e]">
            {factoryYear} · 示範
          </p>
          <h2 className="text-[15px] font-semibold text-[#2c3b4e]">集團統計</h2>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} className="border border-[#b7c6d4] px-1.5 text-[12px] text-[#2c3b4e] hover:border-[#2c3b4e]">
            關閉
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="border border-[#d3dee8] bg-white px-2 py-1.5">
          <p className="text-[11px] text-[#5a6d7e]">廠區</p>
          <p className="num text-[22px] leading-none text-[#003399]">
            <CountNum value={factorySites.length} play={play} />
          </p>
        </div>
        <div className="border border-[#d3dee8] bg-white px-2 py-1.5">
          <p className="text-[11px] text-[#5a6d7e]">國家</p>
          <p className="num text-[22px] leading-none text-[#003399]">
            <CountNum value={countries} play={play} />
          </p>
        </div>
        <div className="border border-[#d3dee8] bg-white px-2 py-1.5">
          <p className="text-[11px] text-[#5a6d7e]">人員</p>
          <p className="num text-[22px] leading-none text-[#003399]">
            <CountNum value={staffTotal()} play={play} />
          </p>
        </div>
        <div className="border border-[#d3dee8] bg-white px-2 py-1.5">
          <p className="text-[11px] text-[#5a6d7e]">綜合均分</p>
          <p className="num text-[22px] leading-none text-[#003399]">
            <CountNum value={averageScore("overall")} play={play} />
          </p>
        </div>
      </div>
      <PillarRings
        play={play}
        size={72}
        scores={[
          { label: "環境", value: averageScore("e"), color: pillarColor.e },
          { label: "社會", value: averageScore("s"), color: pillarColor.s },
          { label: "治理", value: averageScore("g"), color: pillarColor.g },
        ]}
      />
      <div>
        <p className="mb-1 text-[11px] text-[#5a6d7e]">各廠綜合</p>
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
                    on ? "border-[#2c3b4e] bg-[#2c3b4e] text-white" : "border-[#d3dee8] bg-white text-[#1a2332] hover:border-[#2c3b4e]"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: markerColor[site.id] }} />
                  <span className="truncate">{site.name}</span>
                  <span className={`num ${on ? "text-white" : "text-[#003399]"}`}>{site.scores.overall}</span>
                </button>
                <div className="mt-0.5 h-1 bg-[#d5e1eb]">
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
          <p className="text-[11px] text-[#5a6d7e]">{site.role}</p>
          <p className="text-[15px] font-semibold text-[#1a2332]">{site.name}</p>
          <p className="text-[12px] text-[#5c6b7a]">
            {site.country} · {site.place}
          </p>
        </div>
        <div className="flex items-start gap-2">
          <div className="text-right">
            <p className="num text-[28px] leading-none text-[#003399]">
              <Tick value={String(site.scores.overall)} play={play} />
            </p>
            <p className="text-[11px] text-[#5a6d7e]">綜合</p>
          </div>
          <button type="button" onClick={onClose} className="border border-[#b7c6d4] px-1.5 text-[12px] text-[#2c3b4e] hover:border-[#2c3b4e]" aria-label="關閉資料卡">
            關閉
          </button>
        </div>
      </div>
      <div className="mt-2">
        <PillarRings scores={pillarScores(site.scores)} play={play} size={62} />
      </div>
      <ul className="mt-2 grid gap-0.5 text-[11px]">
        {site.facts.slice(0, 3).map((fact) => (
          <li key={fact.label} className="flex items-baseline justify-between gap-2">
            <span className="text-[#5a6d7e]">{fact.label}</span>
            <span className="text-[#1a2332]">{fact.value}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-1 grid gap-1">
        {site.metrics.map((metric) => (
          <li key={metric.label} className="flex items-baseline justify-between gap-2 text-[12px]">
            <span className="text-[#1a2332]">{metric.label}</span>
            <span className="shrink-0 text-[#003399]">
              <Tick value={metric.value} play={play} />
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onOpenDetail} className="mt-2 w-full border border-[#2c3b4e] bg-[#2c3b4e] px-2 py-1 text-[12px] text-white hover:bg-[#1a2332]">
        完整分數
      </button>
    </div>
  );
}

function ScoreRows({ items, play, color }: { items: ScoreItem[]; play: boolean; color: string }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((item) => {
        const read = ringRead(item);
        const share = formatShare(read.pct, read.digits);
        const complement = formatShare(Math.max(0, 100 - read.pct), read.digits);
        return (
          <li key={item.name} className="flex gap-3 border border-[#d3dee8] bg-white p-2.5">
            <Donut
              pct={read.pct}
              color={color}
              play={play}
              size={76}
              digits={read.digits}
              center={read.center}
              label={read.kind === "占比" ? `${item.name} ${read.main} ${share}%` : `${item.name}分數 ${item.score}`}
              restColor={read.kind === "占比" ? "#c5d3df" : "#d5e1eb"}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold leading-snug text-[#1a2332]">{item.name}</p>
                {read.kind === "占比" ? (
                  <p className="num shrink-0 text-[12px] text-[#003399]">
                    分數 <Tick value={String(item.score)} play={play} />
                  </p>
                ) : null}
              </div>
              <p className="mt-0.5 text-[15px] text-[#1a2332]">
                <Tick value={item.value} play={play} />
              </p>
              <p className="text-[11px] text-[#5a6d7e]">去年 {item.prior}</p>
              <p className="text-[11px] text-[#5a6d7e]">{item.note}</p>
              {read.kind === "占比" ? (
                <p className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-[#3e4a59]">
                  <span>
                    <i className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: color }} />
                    {read.main} {read.center ?? `${share}%`}
                  </span>
                  <span>
                    <i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#c5d3df] align-middle" />
                    {read.rest} {read.restText ?? `${complement}%`}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[#5a6d7e]">圓環為分數，滿分 100</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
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
        className="detail-in max-h-[88vh] w-full max-w-5xl overflow-y-auto border border-[#2c3b4e] bg-[#f3f6f9] p-4 text-[#1a2332] shadow-[0_18px_40px_rgba(44,59,78,0.28)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#5a6d7e]">
              {site.role} · {factoryYear} · 示範讀數
            </p>
            <h2 id="plant-detail-title" className="text-[18px] font-semibold text-[#2c3b4e]">
              {site.name} 項目分數
            </h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="border border-[#b7c6d4] bg-white px-2 py-1 text-[12px] text-[#2c3b4e] hover:border-[#2c3b4e]">
            關閉
          </button>
        </div>
        <div className="mt-3 border border-[#d3dee8] bg-white px-2 py-3">
          <PillarRings
            play={play}
            size={84}
            scores={[{ label: "綜合", value: site.scores.overall, color: "#2c3b4e" }, ...pillarScores(site.scores)]}
          />
          <p className="mt-2 text-center text-[11px] text-[#5a6d7e]">圓環為構面分數，滿分 100。項目裡的占比另以兩色圓環拆開。</p>
        </div>
        <div className="mt-3">
          <h3 className="mb-2 text-[13px] font-semibold text-[#2c3b4e]">基本資料</h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {site.facts.map((fact) => (
              <div key={fact.label} className="border border-[#d3dee8] bg-white px-2 py-1.5">
                <dt className="text-[11px] text-[#5a6d7e]">{fact.label}</dt>
                <dd className="text-[13px] text-[#1a2332]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-4 grid gap-4">
          {groups.map((group) => (
            <div key={group.key}>
              <h3 className="mb-2 text-[13px] font-semibold" style={{ color: pillarColor[group.key] }}>
                {group.title}
              </h3>
              <ScoreRows items={group.items} play={play} color={pillarColor[group.key]} />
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
  const [basemapId, setBasemapId] = useState<BasemapId>("light");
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
    <div className={`factory-map flex h-screen min-h-0 w-full max-w-full flex-col overflow-hidden bg-[#e6eef4] text-[13px] text-[#1a2332] ${basemap.dark ? "basemap-dark" : ""}`}>
      <style>{`
        .factory-map .leaflet-container { background: #d7e1ea; font-family: inherit; }
        .factory-map.basemap-dark .leaflet-container { background: #1a222b; }
        .factory-map .leaflet-bar { border: 0; box-shadow: none; }
        .factory-map .leaflet-bar a {
          background: #2c3b4e;
          color: #f3f6f9;
          border: 1px solid #1a2332;
          width: 30px;
          height: 30px;
          line-height: 28px;
        }
        .factory-map .leaflet-bar a:hover { background: #1a2332; }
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
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#1a2332] bg-[#2c3b4e] px-3 py-2 text-white">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-[15px] font-semibold tracking-wide">{mapTitle}</h1>
          <span className="border border-white/40 px-1.5 py-0.5 text-[12px] text-[#d9e2ec]">示範</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
          <p className="text-[#d9e2ec]">
            總部台北
            <span className="mx-2 text-[#8ea0b5]">·</span>
            <span className="num">{factoryYear}</span>
          </p>
          <Link href="/" className="text-[#d9e2ec] underline">
            回首頁
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-1 border-b border-[#c5d3df] bg-[#f3f6f9] px-2 py-1.5">
        {factorySites.map((site) => {
          const on = site.id === selectedId;
          return (
            <button
              key={site.id}
              type="button"
              aria-pressed={on}
              onClick={() => chooseSite(site.id)}
              className={`border px-2 py-1 text-[12px] ${
                on ? "border-[#2c3b4e] bg-[#2c3b4e] text-white" : "border-[#c5d3df] bg-white text-[#1a2332] hover:border-[#2c3b4e]"
              }`}
            >
              <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: markerColor[site.id] }} />
              {site.name}
              <span className={`num ml-1 ${on ? "text-white" : "text-[#003399]"}`}>{site.scores.overall}</span>
            </button>
          );
        })}
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button
            type="button"
            className="border border-[#2c3b4e] bg-[#2c3b4e] px-2 py-1 text-[12px] text-white md:hidden"
            onClick={() => setStatsOpen(true)}
          >
            統計
          </button>
          <span className="px-1 text-[11px] text-[#5a6d7e]">底圖</span>
          {basemaps.map((item) => {
            const on = item.id === basemapId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() => setBasemapId(item.id)}
                className={`border px-2 py-1 text-[12px] ${
                  on ? "border-[#2c3b4e] bg-[#2c3b4e] text-white" : "border-[#c5d3df] bg-white text-[#1a2332] hover:border-[#2c3b4e]"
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
            <line x1={anchor.x} y1={anchor.y} x2={card.lineX} y2={card.lineY} stroke="#ffffff" strokeWidth="6" strokeOpacity="0.9" />
            <line x1={anchor.x} y1={anchor.y} x2={card.lineX} y2={card.lineY} stroke="#1d4e89" strokeWidth="2" />
          </svg>
        ) : null}
        {card && panel && panelSite ? (
          <article
            key={panel.id}
            className={`absolute z-[600] hidden w-[300px] border border-[#2c3b4e] bg-[#f3f6f9]/95 p-3 shadow-[0_10px_28px_rgba(44,59,78,0.28)] md:block ${
              panel.phase === "in" ? "card-in" : "card-out"
            }`}
            style={{ left: card.left, top: card.top }}
          >
            <PlantReadout site={panelSite} play={play} onClose={() => setSelectedId(null)} onOpenDetail={() => setDetailOpen(true)} />
          </article>
        ) : null}
      </div>
      <aside className="hidden w-[280px] shrink-0 border-l border-[#c5d3df] bg-[#f3f6f9] md:block">
        <GroupStats selectedId={selectedId} play onSelect={chooseSite} />
      </aside>
      </div>
      {statsOpen ? (
        <div className="fixed inset-0 z-[1200] bg-black/55 md:hidden" role="presentation" onClick={() => setStatsOpen(false)}>
          <aside className="detail-in absolute inset-y-0 right-0 w-[min(100%,320px)] border-l border-[#2c3b4e] bg-[#f3f6f9]" onClick={(event) => event.stopPropagation()}>
            <GroupStats selectedId={selectedId} play={statsOpen} onSelect={chooseSite} onClose={() => setStatsOpen(false)} />
          </aside>
        </div>
      ) : null}

      {panel && panelSite ? (
        <section className={`max-h-[46vh] overflow-y-auto border-t border-[#2c3b4e] bg-[#f3f6f9] px-3 py-2 md:hidden ${panel.phase === "in" ? "sheet-in" : "sheet-out"}`}>
          <PlantReadout site={panelSite} play={play} onClose={() => setSelectedId(null)} onOpenDetail={() => setDetailOpen(true)} />
        </section>
      ) : null}
      {detailOpen && panelSite ? <DetailWindow site={panelSite} play={detailOpen} onClose={() => setDetailOpen(false)} /> : null}
    </div>
  );
}

function dotIcon(L: typeof import("leaflet"), id: string, active: boolean) {
  const color = markerColor[id] ?? "#1d4e89";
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
  const height = 372;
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
