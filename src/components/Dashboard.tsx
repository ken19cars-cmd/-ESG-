"use client";

import { useState } from "react";
import { clientMeta, trend, yearData, years, type Year } from "@/lib/sample-client";

const tones = {
  overall: "#1a211e",
  e: "#1f6b4a",
  s: "#2c5278",
  g: "#8d5a3c",
};

function previousYear(year: Year): Year | null {
  const index = years.indexOf(year);
  return index > 0 ? years[index - 1] : null;
}

function TrendChart({
  year,
  onPick,
}: {
  year: Year;
  onPick: (y: Year) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const height = 220;
  const padX = 36;
  const padY = 28;
  const keys = ["e", "s", "g"] as const;
  const colors = { e: tones.e, s: tones.s, g: tones.g };
  const x = (i: number) => padX + (i * (width - padX * 2)) / (trend.length - 1);
  const y = (v: number) => height - padY - ((v - 50) / 50) * (height - padY * 2);
  const active = hover ?? trend.findIndex((row) => row.year === year);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="四年 ESG 分數軌跡">
      {[60, 70, 80, 90].map((tick) => (
        <g key={tick}>
          <line x1={padX} x2={width - padX} y1={y(tick)} y2={y(tick)} stroke="#e7e9e6" />
          <text x="4" y={y(tick) + 3} fontSize="11" fill="#7a857f">
            {tick}
          </text>
        </g>
      ))}
      {keys.map((key) => {
        const d = trend.map((row, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(row[key])}`).join(" ");
        return <path key={key} d={d} fill="none" stroke={colors[key]} strokeWidth="2.5" />;
      })}
      {trend.map((row, i) => (
        <g
          key={row.year}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(null)}
          onClick={() => onPick(row.year as Year)}
          className="cursor-pointer"
        >
          <rect x={x(i) - 36} y={12} width="72" height={height - 24} fill="transparent" />
          {keys.map((key) => (
            <circle key={key} cx={x(i)} cy={y(row[key])} r={active === i ? 5 : 3.5} fill={colors[key]} />
          ))}
          <text
            x={x(i)}
            y={height - 8}
            textAnchor="middle"
            fontSize="12"
            fill={row.year === year ? "#1a211e" : "#7a857f"}
          >
            {row.year}
          </text>
        </g>
      ))}
      {active >= 0 && (
        <g>
          <rect
            x={Math.min(Math.max(8, x(active) - 58), width - 124)}
            y={8}
            width="116"
            height="40"
            rx="8"
            fill="#ffffff"
            stroke="#e3e5e1"
          />
          <text
            x={Math.min(Math.max(66, x(active)), width - 66)}
            y={24}
            textAnchor="middle"
            fontSize="11"
            fill="#7a857f"
          >
            {trend[active].year}
          </text>
          <text
            x={Math.min(Math.max(66, x(active)), width - 66)}
            y={40}
            textAnchor="middle"
            fontSize="12"
            fill="#1a211e"
          >
            E {trend[active].e}　S {trend[active].s}　G {trend[active].g}
          </text>
        </g>
      )}
    </svg>
  );
}

export function Dashboard() {
  const [year, setYear] = useState<Year>("2025");
  const data = yearData[year];
  const prior = previousYear(year);
  const priorScores = prior ? yearData[prior].scores : null;

  const scores = [
    { key: "overall", label: "綜合", value: data.scores.overall, tone: tones.overall },
    { key: "e", label: "環境", value: data.scores.e, tone: tones.e },
    { key: "s", label: "社會", value: data.scores.s, tone: tones.s },
    { key: "g", label: "治理", value: data.scores.g, tone: tones.g },
  ] as const;

  return (
    <div className="min-h-screen bg-[#f6f7f5] text-[#1a211e]">
      <header className="border-b border-[#e3e5e1] bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight sm:text-[1.35rem]">HoESG企業永續儀表板</h1>
            <p className="mt-1 text-sm text-[#5e6a64]">
              {clientMeta.name}
              <span className="mx-1.5 text-[#c5cbc7]">·</span>
              {clientMeta.industry}
            </p>
          </div>
          <div
            role="group"
            aria-label="年度"
            className="flex max-w-full flex-wrap rounded-lg border border-[#e3e5e1] bg-[#f6f7f5] p-0.5"
          >
            {years.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={year === item}
                onClick={() => setYear(item)}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  year === item ? "bg-white font-medium text-[#1a211e] shadow-sm" : "text-[#5e6a64]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-4 sm:px-6 sm:py-6">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {scores.map((item) => {
            const before = priorScores ? priorScores[item.key] : null;
            const diff = before == null ? null : item.value - before;
            return (
              <article key={item.key} className="rounded-xl border border-[#e3e5e1] bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-[#5e6a64]">{item.label}</p>
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.tone }} />
                </div>
                <p className="num mt-2 text-3xl text-[#1a211e]">{item.value}</p>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#eef0ee]">
                  <div className="h-full rounded-full" style={{ width: `${item.value}%`, background: item.tone }} />
                </div>
                <p className="mt-2 text-xs text-[#5e6a64]">
                  {diff == null ? "基準年" : `較 ${prior} ${diff > 0 ? "+" : ""}${diff}`}
                </p>
              </article>
            );
          })}
        </section>

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {data.financial.map((item) => (
            <article key={item.label} className="rounded-xl border border-[#e3e5e1] bg-white px-4 py-3">
              <p className="text-sm text-[#5e6a64]">{item.label}</p>
              <p className="num mt-2 text-2xl text-[#1a211e]">{item.value}</p>
              <p className="mt-1 text-xs text-[#5e6a64]">{item.hint}</p>
            </article>
          ))}
        </section>

        <section className="rounded-xl border border-[#e3e5e1] bg-white px-4 py-3 sm:px-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">四年分數</h2>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#5e6a64]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: tones.e }} />
                環境
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: tones.s }} />
                社會
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: tones.g }} />
                治理
              </span>
            </p>
          </div>
          <TrendChart year={year} onPick={setYear} />
        </section>

        <section className="grid gap-3 lg:grid-cols-3">
          <article className="rounded-xl border border-[#e3e5e1] bg-white px-4 py-3">
            <h2 className="text-sm font-medium" style={{ color: tones.e }}>
              環境
            </h2>
            <ul className="mt-2">
              {data.environment.map((item) => {
                const shortUnit = item.unit.length <= 2;
                return (
                  <li key={item.name} className="border-t border-[#eef0ee] py-2.5 first:border-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 text-sm">{item.name}</span>
                      <span className="num shrink-0 text-sm">
                        {item.value}
                        {shortUnit ? item.unit : ""}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5e6a64]">
                      {shortUnit ? "" : `${item.unit} · `}
                      較上年 {item.yoy > 0 ? "+" : ""}
                      {item.yoy}% · {item.target}
                    </p>
                  </li>
                );
              })}
            </ul>
          </article>

          <article className="rounded-xl border border-[#e3e5e1] bg-white px-4 py-3">
            <h2 className="text-sm font-medium" style={{ color: tones.s }}>
              社會
            </h2>
            <ul className="mt-2">
              {data.social.map((item) => (
                <li key={item.name} className="border-t border-[#eef0ee] py-2.5 first:border-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-sm">{item.name}</span>
                    <span className="num shrink-0 text-sm">{item.value}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5e6a64]">{item.note}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-[#e3e5e1] bg-white px-4 py-3">
            <h2 className="text-sm font-medium" style={{ color: tones.g }}>
              治理
            </h2>
            <ul className="mt-2">
              {data.governance.map((item) => (
                <li key={item.name} className="border-t border-[#eef0ee] py-2.5 first:border-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-sm">{item.name}</span>
                    <span className="num shrink-0 text-sm">{item.value}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5e6a64]">{item.status}</p>
                </li>
              ))}
            </ul>
          </article>
        </section>
      </main>
    </div>
  );
}
