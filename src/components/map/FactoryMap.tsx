"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { asiaLands, mapFrame, project } from "@/lib/asia-land";
import { factorySites, factoryYear, type FactorySite } from "@/lib/factory-sites";
import { clientMeta } from "@/lib/sample-client";

const pillarColor = { e: "#1f4a3a", s: "#003399", g: "#8a6d00" };

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[11px]">
        <span>{label}</span>
        <span className="num text-[#003399]">{value}</span>
      </div>
      <div className="mt-0.5 h-1 bg-[#e6e6e6]">
        <div className="h-full" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

function PlantCard({ site, active, onSelect }: { site: FactorySite; active: boolean; onSelect: () => void }) {
  const point = project(site.lat, site.lng);
  const gap = 18;
  const edgeX = site.anchor === "right" ? point.x + gap : point.x - gap;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`absolute z-20 hidden w-[200px] text-left md:block ${active ? "z-30 w-[228px]" : ""} ${
        site.anchor === "left" ? "-translate-x-full -translate-y-1/2" : "-translate-y-1/2"
      }`}
      style={{
        left: `${((edgeX / mapFrame.width) * 100).toFixed(2)}%`,
        top: `${((point.y / mapFrame.height) * 100).toFixed(2)}%`,
      }}
    >
      <span
        className={`block border bg-white/95 shadow-[0_8px_18px_rgba(26,42,58,0.16)] ${
          active ? "border-[#2c3b4e] bg-[#fff8c4]" : "border-[#8aa0b4] hover:bg-[#e8f0f8]"
        }`}
      >
        <span className="flex items-center justify-between gap-2 bg-[#2c3b4e] px-2 py-1 text-[12px] text-white">
          <span className="font-medium">{site.name}</span>
          <span className="border border-white/40 px-1 text-[10px]">{site.role}</span>
        </span>
        <span className="block px-2 py-1.5">
          <span className="flex items-end justify-between gap-2">
            <span className="min-w-0">
              <span className="block text-[11px] leading-tight text-[#444]">{site.country}</span>
              <span className="block text-[11px] leading-tight text-[#444]">{site.place}</span>
              <span className="num block text-[26px] leading-none text-[#003399]">{site.scores.overall}</span>
              <span className="text-[11px] text-[#444]">綜合</span>
            </span>
            <span className="grid min-w-[92px] gap-1">
              <Meter label="環境" value={site.scores.e} color={pillarColor.e} />
              <Meter label="社會" value={site.scores.s} color={pillarColor.s} />
              <Meter label="治理" value={site.scores.g} color={pillarColor.g} />
            </span>
          </span>
          {active ? (
            <span className="mt-2 grid gap-1 border-t border-[#d5dee8] pt-1.5">
              <span className="block text-[11px] text-[#444]">{site.staff}</span>
              {site.metrics.map((metric) => (
                <span key={metric.label} className="flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="text-[#333]">{metric.label}</span>
                  <span className="num shrink-0 text-[#003399]">{metric.value}</span>
                </span>
              ))}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}

export function FactoryMap() {
  const [selectedId, setSelectedId] = useState(factorySites[0].id);
  const selected = factorySites.find((site) => site.id === selectedId) ?? factorySites[0];
  const placed = useMemo(
    () => factorySites.map((site) => ({ site, point: project(site.lat, site.lng) })),
    [],
  );
  const hq = placed[0];

  return (
    <div
      className="flex h-screen min-h-0 w-full max-w-full flex-col overflow-hidden bg-[#c5d0dc] text-[13px] text-[#111]"
      style={{ fontFamily: 'var(--font-sans), "Microsoft JhengHei", sans-serif' }}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#8a8a8a] bg-[#2c3b4e] px-3 py-1.5 text-white">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#7dcea0] shadow-[0_0_0_3px_rgba(125,206,160,0.25)]" aria-hidden />
          <h1 className="text-[15px] font-semibold tracking-wide">廠區 ESG 地圖儀表板</h1>
          <span className="border border-white/40 px-1.5 py-0.5 text-[12px]">示範</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p className="opacity-90">
            {clientMeta.name}
            <span className="mx-2 opacity-50">·</span>
            總部台北
          </p>
          <Link href="/" className="underline">
            回首頁
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-1 border-b border-[#b0b0b0] bg-[#d9e2ec] px-2 py-1.5">
        <p className="mr-1 text-[12px] text-[#333]">
          <span className="num text-[#003399]">{factoryYear}</span> 年 · 點廠區看儀表
        </p>
        <div className="flex flex-wrap gap-1" role="group" aria-label="廠區">
          {factorySites.map((site) => (
            <button
              key={site.id}
              type="button"
              aria-pressed={site.id === selected.id}
              onClick={() => setSelectedId(site.id)}
              className={`border px-2 py-0.5 text-[12px] ${
                site.id === selected.id
                  ? "border-[#2c3b4e] bg-white font-semibold shadow-[inset_0_-2px_0_#2c3b4e]"
                  : "border-[#b0b0b0] bg-[#cfd6dd] text-[#333] hover:bg-white"
              }`}
            >
              {site.name}
              <span className="num ml-1 text-[#003399]">{site.scores.overall}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 place-items-center overflow-hidden bg-[#b7cfe3] [container-type:size]">
        <div
          className="relative"
          style={{
            width: `min(100cqw, calc(100cqh * ${mapFrame.width} / ${mapFrame.height}))`,
            height: `min(100cqh, calc(100cqw * ${mapFrame.height} / ${mapFrame.width}))`,
          }}
        >
          <svg
            viewBox={`0 0 ${mapFrame.width} ${mapFrame.height}`}
            className="h-full w-full"
            role="img"
            aria-label="東亞與東南亞廠區地圖"
          >
            <rect width={mapFrame.width} height={mapFrame.height} fill="#b7cfe3" />
            {[100, 110, 120, 130].map((lng) => {
              const x = project(20, lng).x;
              return <line key={lng} x1={x} x2={x} y1={0} y2={mapFrame.height} stroke="#c5d4e2" strokeWidth="1" />;
            })}
            {[10, 20, 30].map((lat) => {
              const y = project(lat, 110).y;
              return <line key={lat} x1={0} x2={mapFrame.width} y1={y} y2={y} stroke="#c5d4e2" strokeWidth="1" />;
            })}
            {asiaLands.map((land) => (
              <path key={land.id} d={land.d} fill="#f7fbfe" stroke="#5d7690" strokeWidth="1.3" />
            ))}
            {placed.slice(1).map(({ site, point }) => (
              <line
                key={site.id}
                x1={hq.point.x}
                y1={hq.point.y}
                x2={point.x}
                y2={point.y}
                stroke="#2c3b4e"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
            ))}
            {placed.map(({ site, point }) => {
              const edgeX = site.anchor === "right" ? point.x + 18 : point.x - 18;
              const on = site.id === selected.id;
              return (
                <g key={site.id}>
                  <line x1={point.x} y1={point.y} x2={edgeX} y2={point.y} stroke="#2c3b4e" strokeWidth={on ? 1.6 : 1} className="hidden md:block" />
                  <circle cx={point.x} cy={point.y} r={on ? 7 : 5} fill={on ? "#ffe08a" : "#2c3b4e"} stroke="#1a2a3a" strokeWidth="1.4" />
                  <circle cx={point.x} cy={point.y} r={on ? 12 : 9} fill="none" stroke="#2c3b4e" strokeOpacity="0.45" />
                </g>
              );
            })}
          </svg>

          {placed.map(({ site, point }) => (
            <button
              key={site.id}
              type="button"
              aria-label={site.name}
              aria-pressed={site.id === selected.id}
              onClick={() => setSelectedId(site.id)}
              className="absolute z-10 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${((point.x / mapFrame.width) * 100).toFixed(2)}%`,
                top: `${((point.y / mapFrame.height) * 100).toFixed(2)}%`,
              }}
            />
          ))}

          {factorySites.map((site) => (
            <PlantCard key={site.id} site={site} active={site.id === selected.id} onSelect={() => setSelectedId(site.id)} />
          ))}
        </div>
      </div>

      <section className="border-t border-[#8aa0b4] bg-white md:hidden">
        <div className="flex items-center justify-between bg-[#2c3b4e] px-3 py-1 text-[12px] text-white">
          <h2 className="font-medium">
            {selected.name}
            <span className="ml-2 border border-white/40 px-1">{selected.role}</span>
          </h2>
          <p>
            {selected.country} · {selected.place}
          </p>
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-3 px-3 py-2">
          <div>
            <p className="num text-[28px] leading-none text-[#003399]">{selected.scores.overall}</p>
            <p className="text-[11px] text-[#444]">綜合 · {selected.staff}</p>
          </div>
          <div className="grid gap-1">
            <Meter label="環境" value={selected.scores.e} color={pillarColor.e} />
            <Meter label="社會" value={selected.scores.s} color={pillarColor.s} />
            <Meter label="治理" value={selected.scores.g} color={pillarColor.g} />
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-2 border-t border-[#e4e4e4] px-3 py-2">
          {selected.metrics.map((metric) => (
            <li key={metric.label}>
              <p className="text-[11px] text-[#444]">{metric.label}</p>
              <p className="num text-[14px] text-[#003399]">{metric.value}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
