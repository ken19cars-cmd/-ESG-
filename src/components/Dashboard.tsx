"use client";

import Link from "next/link";
import { useState } from "react";
import { clientMeta, trend, yearData, years, type Year } from "@/lib/sample-client";

type Pillar = "e" | "s" | "g";
type Focus = "all" | Pillar;

const pillarColor: Record<Pillar, string> = {
  e: "#1f4a3a",
  s: "#003399",
  g: "#8a6d00",
};

const pillarLabel: Record<Pillar, string> = {
  e: "環境",
  s: "社會",
  g: "治理",
};

const GAUGE_CX = 80;
const GAUGE_CY = 78;
const GAUGE_R = 58;
const ARC_START = 160;
const ARC_SWEEP = 220;
const ARC_LENGTH = 2 * Math.PI * GAUGE_R * (ARC_SWEEP / 360);

function previousYear(year: Year): Year | null {
  const index = years.indexOf(year);
  return index > 0 ? years[index - 1] : null;
}

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number) {
  const a = polar(cx, cy, r, start);
  const b = polar(cx, cy, r, end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;
}

function Gauge({
  label,
  value,
  delta,
  color,
  active,
  onClick,
}: {
  label: string;
  value: number;
  delta: string;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  const pct = Math.max(0, Math.min(100, value)) / 100;
  const tip = polar(GAUGE_CX, GAUGE_CY, GAUGE_R - 18, ARC_START + ARC_SWEEP * pct);
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-w-0 flex-col items-center border px-2 py-2 text-center ${
        active
          ? "border-[#2c3b4e] bg-[#fff8c4] shadow-[inset_0_0_0_2px_#2c3b4e]"
          : "border-[#c8c8c8] bg-[#f7f9fb] hover:bg-[#e8f0f8]"
      }`}
    >
      <svg viewBox="0 0 160 108" className="h-[92px] w-full max-w-[168px]" role="img" aria-label={`${label} ${value}`}>
        <path d={arcPath(GAUGE_CX, GAUGE_CY, GAUGE_R, ARC_START, ARC_START + ARC_SWEEP)} fill="none" stroke="#d5dee8" strokeWidth="9" />
        <path
          d={arcPath(GAUGE_CX, GAUGE_CY, GAUGE_R, ARC_START, ARC_START + ARC_SWEEP)}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeDasharray={ARC_LENGTH}
          strokeDashoffset={ARC_LENGTH * (1 - pct)}
          style={{ transition: "stroke-dashoffset 500ms ease" }}
        />
        {[0, 50, 100].map((tick) => {
          const angle = ARC_START + ARC_SWEEP * (tick / 100);
          const inner = polar(GAUGE_CX, GAUGE_CY, GAUGE_R + 8, angle);
          const outer = polar(GAUGE_CX, GAUGE_CY, GAUGE_R + 14, angle);
          return <line key={tick} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="#8aa0b4" strokeWidth="1.5" />;
        })}
        <line x1={GAUGE_CX} y1={GAUGE_CY} x2={tip.x} y2={tip.y} stroke="#1a2a3a" strokeWidth="2.5" />
        <circle cx={tip.x} cy={tip.y} r="2.5" fill={color} />
        <circle cx={GAUGE_CX} cy={GAUGE_CY} r="5" fill="#2c3b4e" />
        <circle cx={GAUGE_CX} cy={GAUGE_CY} r="2" fill="#fff8c4" />
      </svg>
      <p className="num -mt-3 text-[28px] leading-none text-[#003399]">{value}</p>
      <p className="mt-1 flex items-center gap-1 text-[12px] font-medium">
        <span className="inline-block h-2 w-2" style={{ background: color }} />
        {label}
      </p>
      <p className="text-[12px] text-[#444]">{delta}</p>
    </button>
  );
}

function TrendChart({
  year,
  focus,
  onPick,
}: {
  year: Year;
  focus: Focus;
  onPick: (y: Year) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const height = 210;
  const padX = 36;
  const padY = 28;
  const keys: Pillar[] = ["e", "s", "g"];
  const x = (i: number) => padX + (i * (width - padX * 2)) / (trend.length - 1);
  const y = (v: number) => height - padY - ((v - 50) / 50) * (height - padY * 2);
  const active = hover ?? trend.findIndex((row) => row.year === year);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="四年 ESG 分數軌跡">
      {[60, 70, 80, 90].map((tick) => (
        <g key={tick}>
          <line x1={padX} x2={width - padX} y1={y(tick)} y2={y(tick)} stroke="#d5dee8" />
          <text x="4" y={y(tick) + 3} fontSize="11" fill="#555">
            {tick}
          </text>
        </g>
      ))}
      {keys.map((key) => {
        const emphasized = focus === "all" || focus === key;
        const d = trend.map((row, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(row[key])}`).join(" ");
        return (
          <path key={key} d={d} fill="none" stroke={pillarColor[key]} strokeWidth={emphasized ? 3 : 1.6} opacity={emphasized ? 1 : 0.22} />
        );
      })}
      {trend.map((row, i) => (
        <g key={row.year} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => onPick(row.year as Year)} className="cursor-pointer">
          <rect x={x(i) - 36} y={12} width="72" height={height - 24} fill="transparent" />
          {keys.map((key) => {
            const emphasized = focus === "all" || focus === key;
            return <circle key={key} cx={x(i)} cy={y(row[key])} r={active === i && emphasized ? 5.5 : 3.5} fill={pillarColor[key]} opacity={emphasized ? 1 : 0.22} />;
          })}
          <text x={x(i)} y={height - 8} textAnchor="middle" fontSize="12" fill={row.year === year ? "#111" : "#555"} fontWeight={row.year === year ? 700 : 400}>
            {row.year}
          </text>
        </g>
      ))}
      {active >= 0 && (
        <g>
          <rect x={Math.min(Math.max(8, x(active) - 62), width - 132)} y={8} width="124" height="42" fill="#fff8c4" stroke="#2c3b4e" />
          <text x={Math.min(Math.max(70, x(active)), width - 70)} y={24} textAnchor="middle" fontSize="11" fill="#333">
            {trend[active].year}
          </text>
          <text x={Math.min(Math.max(70, x(active)), width - 70)} y={40} textAnchor="middle" fontSize="12" fill="#003399">
            E {trend[active].e}　S {trend[active].s}　G {trend[active].g}
          </text>
        </g>
      )}
    </svg>
  );
}

type Selected = { group: "environment"; name: string } | { group: "social"; name: string } | { group: "governance"; name: string };

function reading(year: Year, selected: Selected): { value: string; detail: string; number: number | null } {
  const slice = yearData[year];
  if (selected.group === "environment") {
    const row = slice.environment.find((item) => item.name === selected.name);
    if (!row) return { value: "—", detail: "", number: null };
    const short = row.unit.length <= 2;
    return {
      value: short ? `${row.value}${row.unit}` : String(row.value),
      detail: short ? "" : row.unit,
      number: row.value,
    };
  }
  if (selected.group === "social") {
    const row = slice.social.find((item) => item.name === selected.name);
    const value = row?.value ?? "—";
    const parsed = Number.parseFloat(value.replace(/,/g, ""));
    return { value, detail: "", number: Number.isFinite(parsed) ? parsed : null };
  }
  const row = slice.governance.find((item) => item.name === selected.name);
  const value = row?.value ?? "—";
  const parsed = Number.parseFloat(value.replace(/,/g, ""));
  return { value, detail: "", number: Number.isFinite(parsed) ? parsed : null };
}

function deltaText(current: number, before: number | null, prior: Year | null) {
  if (before == null || prior == null) return "基準年";
  const diff = current - before;
  return `較 ${prior} ${diff > 0 ? "+" : ""}${diff}`;
}

export function Dashboard() {
  const [year, setYear] = useState<Year>("2025");
  const [focus, setFocus] = useState<Focus>("all");
  const [selected, setSelected] = useState<Selected | null>(null);
  const data = yearData[year];
  const prior = previousYear(year);
  const priorScores = prior ? yearData[prior].scores : null;

  function pickFocus(next: Focus) {
    setFocus((current) => (current === next && next !== "all" ? "all" : next));
  }

  function pickRow(next: Selected) {
    setSelected((current) => (current?.name === next.name && current.group === next.group ? null : next));
    if (next.group === "environment") setFocus("e");
    if (next.group === "social") setFocus("s");
    if (next.group === "governance") setFocus("g");
  }

  const dim = (pillar: Pillar) => focus !== "all" && focus !== pillar;
  const gauges = [
    { key: "overall" as const, label: "綜合", value: data.scores.overall, color: "#2c3b4e" },
    { key: "e" as const, label: "環境", value: data.scores.e, color: pillarColor.e },
    { key: "s" as const, label: "社會", value: data.scores.s, color: pillarColor.s },
    { key: "g" as const, label: "治理", value: data.scores.g, color: pillarColor.g },
  ];
  const readings = selected ? years.map((item) => ({ year: item, ...reading(item, selected) })) : [];
  const magnitudes = readings.map((item) => item.number).filter((item): item is number => item != null);
  const peak = magnitudes.length ? Math.max(...magnitudes) : 0;

  return (
    <div
      className="min-h-screen w-full max-w-full overflow-x-clip bg-[#c5d0dc] p-2 text-[13px] text-[#111] sm:p-4"
      style={{ fontFamily: 'var(--font-sans), "Microsoft JhengHei", sans-serif' }}
    >
      <div className="mx-auto flex min-h-[calc(100vh-1rem)] max-w-[1200px] flex-col border-2 border-[#1a2a3a] bg-[#2c3b4e] shadow-[0_18px_40px_rgba(17,24,39,0.28)] sm:min-h-[calc(100vh-2rem)]">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 text-white">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#7dcea0] shadow-[0_0_0_3px_rgba(125,206,160,0.25)]" aria-hidden />
            <h1 className="text-[15px] font-semibold tracking-wide">HoESG企業永續儀表板</h1>
            <span className="border border-white/40 px-1.5 py-0.5 text-[12px]">{clientMeta.ticker}</span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
            <p className="opacity-90">
              {clientMeta.name}
              <span className="mx-2 opacity-50">·</span>
              {clientMeta.industry}
            </p>
            <Link href="/map" className="underline">
              廠區地圖
            </Link>
            <Link href="/workbench" className="underline">
              計算系統
            </Link>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-y border-[#1a2a3a] bg-[#d9e2ec] px-2 py-1.5">
          <div className="flex flex-wrap gap-1" role="group" aria-label="年度">
            {years.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={year === item}
                onClick={() => setYear(item)}
                className={`border px-3 py-1 text-[12px] ${
                  year === item
                    ? "border-[#2c3b4e] bg-white font-semibold shadow-[inset_0_-2px_0_#2c3b4e]"
                    : "border-[#b0b0b0] bg-[#cfd6dd] text-[#333] hover:bg-white"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <p className="text-[12px] text-[#333] sm:ml-auto">
            <span className="num text-[#003399]">{year}</span>
            <span> 年畫面</span>
            {focus !== "all" ? (
              <span className="ml-2 font-semibold" style={{ color: pillarColor[focus] }}>
                正在看{pillarLabel[focus]}
              </span>
            ) : (
              <span className="ml-2">四項分數同時顯示</span>
            )}
          </p>
        </div>

        <div className="grid flex-1 content-start gap-2 bg-[#e7edf3] p-2">
          <section className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4" aria-label="分數儀表">
            {gauges.map((item) => (
              <Gauge
                key={item.key}
                label={item.label}
                value={item.value}
                color={item.color}
                delta={deltaText(item.value, priorScores ? priorScores[item.key] : null, prior)}
                active={item.key === "overall" ? focus === "all" : focus === item.key}
                onClick={() => pickFocus(item.key === "overall" ? "all" : item.key)}
              />
            ))}
          </section>

          <section className="grid min-w-0 gap-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
            <div className="min-w-0 border border-[#8aa0b4] bg-white px-3 py-2">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[13px] font-semibold">四年軌跡</h2>
                <div className="flex flex-wrap gap-1">
                  {(["e", "s", "g"] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={focus === key}
                      onClick={() => pickFocus(key)}
                      className={`border px-2 py-0.5 text-[12px] ${
                        focus === key ? "border-[#1a2a3a] bg-[#2c3b4e] text-white" : "border-[#8aa0b4] bg-white text-[#123]"
                      }`}
                    >
                      <span className="mr-1 inline-block h-2 w-2 align-middle" style={{ background: pillarColor[key] }} />
                      {pillarLabel[key]}
                    </button>
                  ))}
                </div>
              </div>
              <TrendChart year={year} focus={focus} onPick={setYear} />
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-2">
              {data.financial.map((item) => (
                <div key={item.label} className="flex min-w-0 flex-col border border-[#8aa0b4] bg-white">
                  <p className="bg-[#2c3b4e] px-2 py-1 text-[12px] text-white">{item.label}</p>
                  <div className="flex flex-1 flex-col justify-center bg-[#fff8c4] px-2 py-2">
                    <p className="num text-[20px] leading-tight break-words text-[#003399] sm:text-[22px]">{item.value}</p>
                    <p className="mt-1 text-[12px] break-words text-[#444]">{item.hint}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="min-w-0 border border-[#8aa0b4] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#2c3b4e] px-3 py-1.5 text-[12px] text-white">
              <h2 className="font-medium">{selected ? selected.name : "指標讀數"}</h2>
              <p className="opacity-80">{selected ? "點年份，整面儀表切換" : "點下面任一指標，展開四年讀數"}</p>
            </div>
            {selected ? (
              <div className="grid grid-cols-2 sm:grid-cols-4">
                {readings.map((item) => (
                  <button
                    key={item.year}
                    type="button"
                    onClick={() => setYear(item.year)}
                    className={`border border-[#c8c8c8] px-3 py-2 text-left ${year === item.year ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"}`}
                  >
                    <p className="text-[12px]">{item.year}</p>
                    <p className="num text-[18px] leading-tight break-words text-[#003399]">{item.value}</p>
                    {item.detail ? <p className="text-[11px] break-words text-[#444]">{item.detail}</p> : null}
                    {item.number != null && peak > 0 ? (
                      <span className="mt-2 block h-1.5 bg-[#e6e6e6]">
                        <span className="block h-full bg-[#2c3b4e]" style={{ width: `${Math.max(8, (item.number / peak) * 100)}%` }} />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </section>

          <section className="grid min-w-0 gap-2 lg:grid-cols-3">
            <article className={`min-w-0 border border-[#8aa0b4] bg-white ${dim("e") ? "opacity-40" : ""}`}>
              <button type="button" onClick={() => pickFocus("e")} className="flex w-full items-center justify-between bg-[#1f4a3a] px-2 py-1.5 text-left text-white">
                <span className="text-[12px] font-medium">環境</span>
                <span className="num text-[16px]">{data.scores.e}</span>
              </button>
              <ul>
                {data.environment.map((item) => {
                  const on = selected?.group === "environment" && selected.name === item.name;
                  const short = item.unit.length <= 2;
                  return (
                    <li key={item.name}>
                      <button
                        type="button"
                        onClick={() => pickRow({ group: "environment", name: item.name })}
                        className={`block w-full border-t border-[#e4e4e4] px-2 py-1.5 text-left ${on ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"}`}
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0">{item.name}</span>
                          <span className="num shrink-0 text-[#003399]">
                            {item.value}
                            {short ? item.unit : ""}
                          </span>
                        </span>
                        <span className="mt-1 block h-1.5 bg-[#e6e6e6]">
                          <span className="block h-full bg-[#1f4a3a]" style={{ width: `${item.bar}%` }} />
                        </span>
                        <span className="mt-1 block text-[12px] text-[#444]">
                          {short ? "" : `${item.unit} · `}
                          較上年 {item.yoy > 0 ? "+" : ""}
                          {item.yoy}% · {item.target}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>

            <article className={`min-w-0 border border-[#8aa0b4] bg-white ${dim("s") ? "opacity-40" : ""}`}>
              <button type="button" onClick={() => pickFocus("s")} className="flex w-full items-center justify-between bg-[#003399] px-2 py-1.5 text-left text-white">
                <span className="text-[12px] font-medium">社會</span>
                <span className="num text-[16px]">{data.scores.s}</span>
              </button>
              <ul>
                {data.social.map((item) => {
                  const on = selected?.group === "social" && selected.name === item.name;
                  const width = item.value.trim().endsWith("%") ? Number.parseFloat(item.value) : null;
                  return (
                    <li key={item.name}>
                      <button
                        type="button"
                        onClick={() => pickRow({ group: "social", name: item.name })}
                        className={`block w-full border-t border-[#e4e4e4] px-2 py-1.5 text-left ${on ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"}`}
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0">{item.name}</span>
                          <span className="num shrink-0 text-[#003399]">{item.value}</span>
                        </span>
                        {width != null ? (
                          <span className="mt-1 block h-1.5 bg-[#e6e6e6]">
                            <span className="block h-full bg-[#003399]" style={{ width: `${Math.min(100, width)}%` }} />
                          </span>
                        ) : null}
                        <span className="mt-1 block text-[12px] text-[#444]">{item.note}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>

            <article className={`min-w-0 border border-[#8aa0b4] bg-white ${dim("g") ? "opacity-40" : ""}`}>
              <button type="button" onClick={() => pickFocus("g")} className="flex w-full items-center justify-between bg-[#8a6d00] px-2 py-1.5 text-left text-white">
                <span className="text-[12px] font-medium">治理</span>
                <span className="num text-[16px]">{data.scores.g}</span>
              </button>
              <ul>
                {data.governance.map((item) => {
                  const on = selected?.group === "governance" && selected.name === item.name;
                  const lamp = /待|追蹤|進行|建置/.test(item.status) ? "#8a6d00" : "#1f4a3a";
                  return (
                    <li key={item.name}>
                      <button
                        type="button"
                        onClick={() => pickRow({ group: "governance", name: item.name })}
                        className={`block w-full border-t border-[#e4e4e4] px-2 py-1.5 text-left ${on ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"}`}
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0">{item.name}</span>
                          <span className="num shrink-0 text-[#003399]">{item.value}</span>
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-[12px] text-[#444]">
                          <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: lamp }} />
                          {item.status}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>
          </section>
        </div>
      </div>
    </div>
  );
}
