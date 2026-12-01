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

function previousYear(year: Year): Year | null {
  const index = years.indexOf(year);
  return index > 0 ? years[index - 1] : null;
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
  const height = 220;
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
          <path
            key={key}
            d={d}
            fill="none"
            stroke={pillarColor[key]}
            strokeWidth={emphasized ? 3 : 1.6}
            opacity={emphasized ? 1 : 0.2}
          />
        );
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
          {keys.map((key) => {
            const emphasized = focus === "all" || focus === key;
            return (
              <circle
                key={key}
                cx={x(i)}
                cy={y(row[key])}
                r={active === i && emphasized ? 5.5 : 3.5}
                fill={pillarColor[key]}
                opacity={emphasized ? 1 : 0.2}
              />
            );
          })}
          <text
            x={x(i)}
            y={height - 8}
            textAnchor="middle"
            fontSize="12"
            fill={row.year === year ? "#111" : "#555"}
            fontWeight={row.year === year ? 700 : 400}
          >
            {row.year}
          </text>
        </g>
      ))}
      {active >= 0 && (
        <g>
          <rect
            x={Math.min(Math.max(8, x(active) - 62), width - 132)}
            y={8}
            width="124"
            height="42"
            fill="#fff8c4"
            stroke="#2c3b4e"
          />
          <text
            x={Math.min(Math.max(70, x(active)), width - 70)}
            y={24}
            textAnchor="middle"
            fontSize="11"
            fill="#333"
          >
            {trend[active].year}
          </text>
          <text
            x={Math.min(Math.max(70, x(active)), width - 70)}
            y={40}
            textAnchor="middle"
            fontSize="12"
            fill="#003399"
          >
            E {trend[active].e}　S {trend[active].s}　G {trend[active].g}
          </text>
        </g>
      )}
    </svg>
  );
}

type Selected =
  | { group: "environment"; name: string }
  | { group: "social"; name: string }
  | { group: "governance"; name: string };

function yearValue(year: Year, selected: Selected): string {
  const slice = yearData[year];
  if (selected.group === "environment") {
    const row = slice.environment.find((item) => item.name === selected.name);
    if (!row) return "—";
    return row.unit.length <= 2 ? `${row.value}${row.unit}` : `${row.value} ${row.unit}`;
  }
  if (selected.group === "social") {
    return slice.social.find((item) => item.name === selected.name)?.value ?? "—";
  }
  return slice.governance.find((item) => item.name === selected.name)?.value ?? "—";
}

export function Dashboard() {
  const [year, setYear] = useState<Year>("2025");
  const [focus, setFocus] = useState<Focus>("all");
  const [selected, setSelected] = useState<Selected | null>(null);
  const data = yearData[year];
  const prior = previousYear(year);
  const priorScores = prior ? yearData[prior].scores : null;

  const scores = [
    { key: "overall" as const, label: "綜合", value: data.scores.overall },
    { key: "e" as const, label: "環境", value: data.scores.e },
    { key: "s" as const, label: "社會", value: data.scores.s },
    { key: "g" as const, label: "治理", value: data.scores.g },
  ];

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

  return (
    <div
      className="min-h-screen w-full max-w-full overflow-x-clip bg-[#ececec] text-[13px] text-[#111]"
      style={{ fontFamily: '"PMingLiU", "Microsoft JhengHei", var(--font-sans), sans-serif' }}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8a8a8a] bg-[#2c3b4e] px-3 py-1.5 text-[13px] text-white">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
          <h1 className="text-[14px] font-semibold">HoESG企業永續儀表板</h1>
          <span className="opacity-80">{clientMeta.name}</span>
        </div>
        <Link href="/workbench" className="underline">
          計算系統
        </Link>
      </header>

      <div className="border-b border-[#b0b0b0] bg-[#d9e2ec] px-3 py-2 text-[13px]">
        <span>{clientMeta.industry}</span>
        <span className="mx-2 text-[#6b7280]">·</span>
        <span>{year} 年</span>
        {focus !== "all" ? (
          <span className="ml-2 font-semibold" style={{ color: pillarColor[focus] }}>
            正在看{pillarLabel[focus]}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-0 border-b border-[#aaa] bg-[#dedede] px-2 pt-1" role="group" aria-label="年度">
        {years.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={year === item}
            onClick={() => setYear(item)}
            className={`mr-1 border border-b-0 px-3 py-1 text-[12px] ${
              year === item ? "border-[#888] bg-white font-semibold" : "border-transparent bg-[#cfd6dd] text-[#333]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <main className="grid min-w-0 gap-3 p-3">
        <section className="grid min-w-0 grid-cols-2 border border-[#888] bg-white lg:grid-cols-4">
          {scores.map((item) => {
            const before = priorScores ? priorScores[item.key] : null;
            const diff = before == null ? null : item.value - before;
            const active = item.key === "overall" ? focus === "all" : focus === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => pickFocus(item.key === "overall" ? "all" : item.key)}
                className={`border border-[#c8c8c8] px-3 py-2 text-left ${
                  active ? "bg-[#fff8c4] shadow-[inset_0_0_0_2px_#2c3b4e]" : "hover:bg-[#e8f0f8]"
                }`}
              >
                <p className="text-[12px]">{item.label}</p>
                <p className="num text-[28px] leading-none text-[#003399]">{item.value}</p>
                <div className="mt-2 h-1.5 bg-[#e6e6e6]">
                  <div
                    className="h-full transition-[width] duration-500"
                    style={{
                      width: `${item.value}%`,
                      background: item.key === "overall" ? "#2c3b4e" : pillarColor[item.key],
                    }}
                  />
                </div>
                <p className="mt-1 text-[12px] text-[#444]">
                  {diff == null ? "基準年" : `較 ${prior} ${diff > 0 ? "+" : ""}${diff}`}
                </p>
              </button>
            );
          })}
        </section>

        <section className="min-w-0 border border-[#888] bg-white">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="bg-[#2c3b4e] text-left text-[12px] text-white">
                <th className="w-[34%] border border-[#888] px-2 py-1 font-medium">財務項目</th>
                <th className="w-[28%] border border-[#888] px-2 py-1 font-medium">數值</th>
                <th className="border border-[#888] px-2 py-1 font-medium">說明</th>
              </tr>
            </thead>
            <tbody>
              {data.financial.map((item) => (
                <tr key={item.label} className="hover:bg-[#e8f0f8]">
                  <td className="border border-[#c8c8c8] px-2 py-1 break-words">{item.label}</td>
                  <td className="num border border-[#c8c8c8] bg-[#fff8c4] px-2 py-1 break-words text-[#003399]">{item.value}</td>
                  <td className="border border-[#c8c8c8] px-2 py-1 break-words text-[#444]">{item.hint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="min-w-0 border border-[#888] bg-white px-3 py-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold">四年分數</h2>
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
        </section>

        <section className="min-w-0 border border-[#888] bg-white">
          <div className="border-b border-[#c8c8c8] bg-[#f4f7fa] px-3 py-1.5 text-[12px] text-[#333]">
            {selected ? (
              <span>
                {selected.name}
                <span className="text-[#6b7280]"> · 點年份切換</span>
              </span>
            ) : (
              "點下面任一列，看這項四年怎麼變"
            )}
          </div>
          {selected ? (
            <div className="grid grid-cols-2 sm:grid-cols-4">
              {years.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setYear(item)}
                  className={`border border-[#c8c8c8] px-3 py-2 text-left ${
                    year === item ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"
                  }`}
                >
                  <p className="text-[12px]">{item}</p>
                  <p className="num text-[16px] text-[#003399]">{yearValue(item, selected)}</p>
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="grid min-w-0 gap-3 lg:grid-cols-3">
          <article className={`min-w-0 border border-[#888] bg-white ${dim("e") ? "opacity-40" : ""} ${focus === "e" ? "shadow-[inset_0_0_0_2px_#1f4a3a]" : ""}`}>
            <h2 className="bg-[#2c3b4e] px-2 py-1 text-[12px] font-medium text-white">環境</h2>
            <ul>
              {data.environment.map((item) => {
                const shortUnit = item.unit.length <= 2;
                const on = selected?.group === "environment" && selected.name === item.name;
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      onClick={() => pickRow({ group: "environment", name: item.name })}
                      className={`block w-full border-t border-[#e4e4e4] px-2 py-1.5 text-left ${
                        on ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0">{item.name}</span>
                        <span className="num shrink-0 text-[#003399]">
                          {item.value}
                          {shortUnit ? item.unit : ""}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#444]">
                        {shortUnit ? "" : `${item.unit} · `}
                        較上年 {item.yoy > 0 ? "+" : ""}
                        {item.yoy}% · {item.target}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </article>

          <article className={`min-w-0 border border-[#888] bg-white ${dim("s") ? "opacity-40" : ""} ${focus === "s" ? "shadow-[inset_0_0_0_2px_#003399]" : ""}`}>
            <h2 className="bg-[#2c3b4e] px-2 py-1 text-[12px] font-medium text-white">社會</h2>
            <ul>
              {data.social.map((item) => {
                const on = selected?.group === "social" && selected.name === item.name;
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      onClick={() => pickRow({ group: "social", name: item.name })}
                      className={`block w-full border-t border-[#e4e4e4] px-2 py-1.5 text-left ${
                        on ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0">{item.name}</span>
                        <span className="num shrink-0 text-[#003399]">{item.value}</span>
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#444]">{item.note}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </article>

          <article className={`min-w-0 border border-[#888] bg-white ${dim("g") ? "opacity-40" : ""} ${focus === "g" ? "shadow-[inset_0_0_0_2px_#8a6d00]" : ""}`}>
            <h2 className="bg-[#2c3b4e] px-2 py-1 text-[12px] font-medium text-white">治理</h2>
            <ul>
              {data.governance.map((item) => {
                const on = selected?.group === "governance" && selected.name === item.name;
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      onClick={() => pickRow({ group: "governance", name: item.name })}
                      className={`block w-full border-t border-[#e4e4e4] px-2 py-1.5 text-left ${
                        on ? "bg-[#ffe08a]" : "hover:bg-[#e8f0f8]"
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0">{item.name}</span>
                        <span className="num shrink-0 text-[#003399]">{item.value}</span>
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#444]">{item.status}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </article>
        </section>
      </main>
    </div>
  );
}
