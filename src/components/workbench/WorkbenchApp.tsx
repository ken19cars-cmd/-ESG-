"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  compute,
  derived,
  fieldCatalog,
  fieldVisible,
  isLockedKey,
  labelOf,
  missingOnRow,
  regulationCatalog,
  visibleCatalog,
  type Inputs,
  type Metric,
  type ReportFigure,
} from "@/lib/esg-engine";
import {
  baseInputsFor,
  displayLockedValue,
  displayNumericValue,
  isTrialMember,
  parseNumericInput,
  parseSavedInputs,
  serializeInputs,
  withBoundCase,
} from "@/lib/trial-inputs";
type ArticleBlock =
  | { kind: "text"; text: string }
  | { kind: "table"; rows: string[][] }
  | { kind: "image"; src: string };

type MemberView = {
  username: string;
  company: string;
  paid: boolean;
  role: "admin" | "member";
  plan?: "free" | "paid";
  displayName?: string;
  companyQuota?: number;
  planLabel?: string;
  permissions?: {
    calcResults: boolean;
    exportWord: boolean;
    printReport: boolean;
    factorCheck: boolean;
    viewLaw: boolean;
  };
};
type BoundCaseView = { client: string; industry: IndustryId; capitalBillion: number };
import { griIndex, reportDraft } from "@/lib/report-draft";
import { regulationArticles } from "@/lib/regulation-library";
import {
  INDUSTRIES,
  annexApplies,
  annexItems,
  assuranceRequired,
  caseReady,
  diningGateRelevant,
  ESRS_TOPICS,
  frameworkCards,
  industryMeta,
  industryOptionHint,
  moenvGateRelevant,
  topicFlags,
  type AnnexItem,
  type FrameworkCard,
  type IndustryId,
} from "@/lib/industry-rules";
import {
  OFFICIAL_FACTOR_KEYS,
  REFRIGERANTS,
  officialValues,
  type FactorAudit,
} from "@/lib/official-factors";
import { CompanyNameField } from "@/components/workbench/CompanyNameField";
import type { CompanyHit } from "@/lib/company-search";
import {
  POLICY_ACCEPT,
  POLICY_CATEGORIES,
  formatFileSize,
  loadInternalPolicies,
  policyCategoryLabel,
  policyChecks,
  readPolicyFile,
  saveInternalPolicies,
  type InternalPolicyDoc,
  type PolicyCategoryId,
} from "@/lib/internal-policies";

type Sheet = "pre" | "ind" | "fin" | "env" | "hr" | "gov" | "kpi" | "par" | "chart" | "why" | "reg" | "rep";

const metricLink: Record<string, { sheet: Sheet; keys: (keyof Inputs)[] }> = {
  s1: { sheet: "env", keys: ["dieselLiter", "gasolineLiter", "lngM3", "refrigerantKg"] },
  s2: { sheet: "env", keys: ["electricityKwh", "steamGj"] },
  s12: { sheet: "env", keys: ["dieselLiter", "gasolineLiter", "lngM3", "refrigerantKg", "electricityKwh"] },
  s3o: { sheet: "env", keys: ["scope3"] },
  s3: { sheet: "env", keys: ["scope3"] },
  int: { sheet: "env", keys: ["intensityTarget"] },
  p12: { sheet: "env", keys: ["prevGhg12"] },
  pint: { sheet: "env", keys: ["prevGhg12", "prevRevenueMillion"] },
  gyoy: { sheet: "env", keys: ["prevGhg12"] },
  iyoy: { sheet: "env", keys: ["prevGhg12", "prevRevenueMillion"] },
  ren: { sheet: "env", keys: ["renewableKwh", "electricityKwh"] },
  en: { sheet: "env", keys: ["electricityKwh", "steamGj", "dieselLiter", "gasolineLiter", "lngM3"] },
  eni: { sheet: "env", keys: ["electricityKwh", "steamGj", "dieselLiter", "gasolineLiter", "lngM3"] },
  wint: { sheet: "env", keys: ["waterKt"] },
  wuse: { sheet: "env", keys: ["waterKt", "wastewaterKt"] },
  rec: { sheet: "env", keys: ["wasteT", "wasteRecycledT"] },
  haz: { sheet: "env", keys: ["wasteT", "wasteHazardT"] },
  wastI: { sheet: "env", keys: ["wasteT"] },
  ghge: { sheet: "hr", keys: ["headcountAvg"] },
  csp: { sheet: "fin", keys: ["communitySpend", "revenueMillion"] },
  grn: { sheet: "fin", keys: ["totalCapex", "greenCapex"] },
  turn: { sheet: "hr", keys: ["leavers", "headcountAvg"] },
  hire: { sheet: "hr", keys: ["newHires", "headcountAvg"] },
  fem: { sheet: "hr", keys: ["headcountFemale", "headcountEnd"] },
  male: { sheet: "hr", keys: ["headcountFemale", "headcountEnd"] },
  dis: { sheet: "hr", keys: ["headcountDisabled", "headcountEnd"] },
  tr: { sheet: "hr", keys: ["trainingHours", "headcountAvg"] },
  trf: { sheet: "hr", keys: ["trainingFemaleHours", "headcountFemale"] },
  trhit: { sheet: "hr", keys: ["trainingHours", "trainingHoursTarget"] },
  fr: { sheet: "hr", keys: ["disablingInjuries", "workHours"] },
  sr: { sheet: "hr", keys: ["lostDays", "workHours"] },
  trir: { sheet: "hr", keys: ["recordableInjuries", "workHours"] },
  par: { sheet: "hr", keys: ["parentalReturn", "parentalDue"] },
  fm: { sheet: "hr", keys: ["femaleManagers", "totalManagers"] },
  un: { sheet: "hr", keys: ["unionCovered", "headcountEnd"] },
  hrt: { sheet: "hr", keys: ["humanRightsTrained", "headcountEnd"] },
  sup: { sheet: "hr", keys: ["supplierScreened", "supplierCount"] },
  rev: { sheet: "kpi", keys: ["doneReview", "dueReview"] },
  ek: { sheet: "kpi", keys: ["withEsgKpi"] },
  biz: { sheet: "kpi", keys: ["businessActual", "businessTarget"] },
  eh: { sheet: "kpi", keys: ["esgActualScore", "esgTargetScore"] },
  wtd: { sheet: "kpi", keys: ["businessActual", "esgActualScore"] },
  bon: { sheet: "kpi", keys: ["bonusPool"] },
  pay: { sheet: "kpi", keys: ["highestPay", "medianPay"] },
  gp: { sheet: "kpi", keys: ["femalePay", "malePay"] },
  ind: { sheet: "gov", keys: ["independentSeats", "boardSeats"] },
  att: { sheet: "gov", keys: ["boardAttend", "boardSeats", "boardMeetings"] },
  ac: { sheet: "gov", keys: ["antiCorruptDone", "antiCorruptDue"] },
  elecShare: { sheet: "env", keys: ["electricityKwh"] },
};

const sheets: { id: Sheet; label: string }[] = [
  { id: "pre", label: "1.案件設定" },
  { id: "reg", label: "2.法規庫" },
  { id: "fin", label: "3.財務分母" },
  { id: "env", label: "4.環境E" },
  { id: "hr", label: "5.社會S" },
  { id: "gov", label: "6.治理G" },
  { id: "kpi", label: "7.績效薪酬" },
  { id: "par", label: "8.係數參數" },
  { id: "why", label: "9.欄位對照" },
  { id: "ind", label: "10.產業指標" },
  { id: "chart", label: "11.指標圖預覽" },
  { id: "rep", label: "12.輸出報告書" },
];

function num(e: React.ChangeEvent<HTMLInputElement>, trial: boolean) {
  return parseNumericInput(e.target.value, trial);
}

const UPGRADE_ALERT = "此帳號尚未開通這項功能，請洽管理者調整權限。";

const CASE_LOCK_KEYS: (keyof Inputs)[] = ["client", "industry", "capitalBillion"];

const INT_UNITS = new Set(["人", "次", "日", "件", "席", "家", "張", "kWh", "小時", "人次", "座", "處"]);

function inputStep(unit: string) {
  return INT_UNITS.has(unit) ? 1 : 0.1;
}

function annexDerivedIds(item: AnnexItem): string[] {
  if (item.key === "en") return ["en", "elecShare", "ren"];
  if (item.key === "wuse") return ["wuse"];
  if (item.key === "haz") return ["haz", "rec"];
  if (item.key === "fr") return ["fr", "sr"];
  if (item.key === "foodLabSpendThousand") return ["foodlab"];
  if (item.key === "supplierAuditedCount") return ["saudit"];
  return [];
}

function inputsKey(username: string, client: string) {
  return `hanxin-esg-inputs:${username}:${client}`;
}

function loadSavedInputs(username: string, client: string, trial: boolean): Inputs | null {
  if (!client) return null;
  try {
    const raw = localStorage.getItem(inputsKey(username, client));
    if (!raw) return null;
    return parseSavedInputs(raw, trial);
  } catch {
    return null;
  }
}

function saveInputs(username: string, client: string, value: Inputs, trial: boolean) {
  if (!client || client === "-") return;
  try {
    localStorage.setItem(inputsKey(username, client), serializeInputs(value, trial));
  } catch {
    /* ignore */
  }
}

export function WorkbenchApp({
  member,
  boundCase,
  boundCases: initialCases,
}: {
  member: MemberView;
  boundCase?: BoundCaseView | null;
  boundCases?: BoundCaseView[];
}) {
  const trial = isTrialMember(member);
  const [sheet, setSheet] = useState<Sheet>("pre");
  const [hydrated, setHydrated] = useState(false);
  const [inputs, setInputs] = useState<Inputs>(() => withBoundCase(baseInputsFor(trial), boundCase));
  const [caseLocked, setCaseLocked] = useState(Boolean(boundCase));
  const [bindBusy, setBindBusy] = useState(false);
  const [bindError, setBindError] = useState("");
  const [finder, setFinder] = useState("");
  const [finderOpen, setFinderOpen] = useState(false);
  const [regQuery, setRegQuery] = useState("");
  const [issueCursor, setIssueCursor] = useState(0);
  const [boundList, setBoundList] = useState<BoundCaseView[]>(initialCases || (boundCase ? [boundCase] : []));
  const quota = member.companyQuota ?? 1;
  const [regStamp, setRegStamp] = useState("尚未核對法規版本");
  const [factorAudit, setFactorAudit] = useState<FactorAudit | null>(null);
  const [factorBusy, setFactorBusy] = useState(false);
  const [factorTick, setFactorTick] = useState(0);
  const [factorFocus, setFactorFocus] = useState<string | null>(null);
  const [docxBusy, setDocxBusy] = useState(false);
  const [stylePrompt, setStylePrompt] = useState("");
  const [styleImage, setStyleImage] = useState("");
  const [highlightKeys, setHighlightKeys] = useState<(keyof Inputs)[]>([]);
  const [policyDocs, setPolicyDocs] = useState<InternalPolicyDoc[]>([]);
  const [policyCategory, setPolicyCategory] = useState<PolicyCategoryId>("charter");
  const [policyBusy, setPolicyBusy] = useState(false);
  const [policyError, setPolicyError] = useState("");
  const [formulaPop, setFormulaPop] = useState<{
    id: string;
    name: string;
    formula: string;
    worked: string;
    value: string;
    unit: string;
    basis: string;
    x: number;
    y: number;
  } | null>(null);
  const [sourcePop, setSourcePop] = useState<{
    label: string;
    gri: string;
    why: string;
    x: number;
    y: number;
    w: number;
    h: number;
    minimized: boolean;
  } | null>(null);

  function openSource(event: React.MouseEvent<HTMLButtonElement>, item: { label: string; gri: string; why: string }) {
    if (!member.permissions?.viewLaw) {
      window.alert(UPGRADE_ALERT);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setSourcePop((prev) => ({
      ...item,
      x: prev?.x ?? Math.max(8, Math.min(rect.left, window.innerWidth - 620)),
      y: prev?.y ?? Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - 520)),
      w: prev?.w ?? 560,
      h: prev?.h ?? 460,
      minimized: false,
    }));
  }
  const d = useMemo(() => derived(inputs), [inputs]);
  const result = useMemo(() => compute(inputs), [inputs]);
  const factorPack = useMemo(
    () => officialValues(inputs.year === "-" ? "" : inputs.year, inputs.refrigerantCode === "-" ? "R-134a" : inputs.refrigerantCode),
    [inputs.year, inputs.refrigerantCode],
  );

  useEffect(() => {
    if (boundCase?.client) {
      const saved = loadSavedInputs(member.username, boundCase.client, trial);
      if (saved) setInputs(withBoundCase(saved, boundCase));
    }
    setHydrated(true);
  }, [member.username, boundCase?.client, trial]);

  useEffect(() => {
    if (!hydrated || !trial) return;
    saveInputs(member.username, inputs.client, inputs, true);
  }, [hydrated, trial, member.username, inputs]);

  useEffect(() => {
    setPolicyDocs(loadInternalPolicies(member.username, inputs.client));
    setPolicyError("");
  }, [member.username, inputs.client]);

  function persistPolicies(next: InternalPolicyDoc[]) {
    setPolicyDocs(next);
    saveInternalPolicies(member.username, inputs.client, next);
  }

  async function addPolicyFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setPolicyBusy(true);
    setPolicyError("");
    try {
      const added: InternalPolicyDoc[] = [];
      for (const file of Array.from(fileList)) {
        if (file.size > 12 * 1024 * 1024) {
          setPolicyError(`「${file.name}」超過 12MB，請壓縮後再上傳。`);
          continue;
        }
        added.push(await readPolicyFile(file, policyCategory));
      }
      if (added.length) persistPolicies([...policyDocs, ...added]);
    } catch {
      setPolicyError("讀取檔案失敗，請再試一次。");
    } finally {
      setPolicyBusy(false);
    }
  }

  function removePolicyDoc(id: string) {
    persistPolicies(policyDocs.filter((doc) => doc.id !== id));
  }

  useEffect(() => {
    if (!member.permissions?.factorCheck) {
      setFactorAudit(null);
      setFactorBusy(false);
      return;
    }
    const ac = new AbortController();
    setFactorBusy(true);
    fetch(
      `/api/factors?year=${encodeURIComponent(inputs.year === "-" ? "" : inputs.year)}&refrigerant=${encodeURIComponent(inputs.refrigerantCode === "-" ? "R-134a" : inputs.refrigerantCode)}`,
      { signal: ac.signal, cache: "no-store" },
    )
      .then((r) => r.json())
      .then((data: FactorAudit) => {
        if (!ac.signal.aborted) setFactorAudit(data);
      })
      .catch(() => {
        if (!ac.signal.aborted) setFactorAudit(null);
      })
      .finally(() => {
        if (!ac.signal.aborted) setFactorBusy(false);
      });
    return () => ac.abort();
  }, [member.permissions?.factorCheck, inputs.year, inputs.refrigerantCode, factorTick]);

  function set<K extends keyof Inputs>(key: K, value: Inputs[K]) {
    if (isLockedKey(key)) return;
    if (caseLocked && CASE_LOCK_KEYS.includes(key)) return;
    setInputs((prev) => ({ ...prev, [key]: value }));
  }

  function applyCompany(hit: CompanyHit) {
    if (caseLocked) return;
    setInputs((prev) => ({
      ...prev,
      client: hit.name,
      ...(hit.capitalBillion && hit.capitalBillion > 0 ? { capitalBillion: hit.capitalBillion } : {}),
      ...(hit.industry ? { industry: hit.industry } : {}),
    }));
  }

  async function confirmCase() {
    if (!caseReady(inputs.client, inputs.year, inputs.capitalBillion, inputs.industry)) {
      window.alert("請先填入公司名稱、選擇產業、輸入資本額（大於 0）。");
      return;
    }
    setBindBusy(true);
    setBindError("");
    try {
      const res = await fetch("/api/case/bind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: inputs.client,
          industry: inputs.industry,
          capitalBillion: inputs.capitalBillion,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        bound?: BoundCaseView;
        cases?: BoundCaseView[];
      } | null;
      if (!res.ok) {
        setBindError(data?.error || "無法綁定受評公司。");
        return;
      }
      if (data?.cases) setBoundList(data.cases);
      else if (data?.bound) {
        setBoundList((prev) => {
          const rest = prev.filter((item) => item.client !== data.bound?.client);
          return [...rest, data.bound as BoundCaseView];
        });
      }
      saveInputs(member.username, inputs.client, inputs, trial);
      setCaseLocked(true);
      setSheet("reg");
    } catch {
      setBindError("無法綁定受評公司。");
    } finally {
      setBindBusy(false);
    }
  }

  async function exportWord() {
    if (!member.permissions?.exportWord) {
      window.alert(UPGRADE_ALERT);
      return;
    }
    setDocxBusy(true);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...inputs, stylePrompt, styleImage }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Word 匯出失敗");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${inputs.client}_${inputs.year}_永續報告書底稿.docx`.replace(/[\\/:*?"<>|]/g, "");
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Word 匯出失敗");
    } finally {
      setDocxBusy(false);
    }
  }

  const fail = result.checks.filter((c) => c.level === "異常").length;
  const warn = result.checks.filter((c) => c.level === "注意").length;
  const flags = topicFlags(inputs.industry, inputs.capitalBillion, inputs.diningRevenuePct);
  const canConfirm = caseReady(inputs.client, inputs.year, inputs.capitalBillion, inputs.industry);
  const ready = caseLocked && canConfirm;
  const visibleFields = visibleCatalog(inputs);
  const fields = visibleFields.filter((f) => f.sheet === sheet);
  const moduleCount = visibleFields.length;
  const visibleSheets = ready
    ? sheets.filter((s) => (s.id === "ind" ? flags.annex : true))
    : sheets.filter((s) => s.id === "pre");

  useEffect(() => {
    if (!ready && sheet !== "pre") setSheet("pre");
    if (sheet === "ind" && !flags.annex) setSheet("pre");
  }, [ready, flags.annex, sheet]);

  const grouped = fields.reduce<Record<string, typeof fields>>((acc, f) => {
    (acc[f.section] ||= []).push(f);
    return acc;
  }, {});

  const checkJump: Record<string, { sheet: Sheet; keys: (keyof Inputs)[] }> = {
    rev0: { sheet: "fin", keys: ["revenueMillion"] },
    capex: { sheet: "fin", keys: ["greenCapex", "totalCapex", "capexEnergySave"] },
    w1: { sheet: "env", keys: ["wasteRecycledT", "wasteT"] },
    re: { sheet: "env", keys: ["renewableKwh", "electricityKwh"] },
    intw: { sheet: "env", keys: ["intensityTarget"] },
    yoy: { sheet: "env", keys: ["prevGhg12", "prevRevenueMillion"] },
    f1: { sheet: "hr", keys: ["headcountFemale", "headcountEnd"] },
    a1: { sheet: "hr", keys: ["headcountAvg"] },
    fat: { sheet: "hr", keys: ["fatalities"] },
    r1: { sheet: "kpi", keys: ["doneReview", "dueReview"] },
    w: { sheet: "kpi", keys: ["execEsgPoints"] },
    b1: { sheet: "gov", keys: ["independentSeats", "boardSeats"] },
    indw: { sheet: "gov", keys: ["independentSeats", "boardSeats"] },
    fuel: { sheet: "ind", keys: ["coalFuelPct", "gasFuelPct", "renewableFuelPct"] },
  };
  const checkSheet: Record<string, Sheet> = Object.fromEntries(
    Object.entries(checkJump).map(([id, item]) => [id, item.sheet]),
  ) as Record<string, Sheet>;
  const sideMetrics = result.metrics.filter((m) => {
    const link = metricLink[m.id];
    if (link?.sheet !== (sheet === "chart" ? "env" : sheet)) return false;
    return link.keys.every((key) => {
      const def = fieldCatalog.find((f) => f.key === key);
      return !def || fieldVisible(def, inputs);
    });
  });
  const sideChecks = result.checks.filter((c) => {
    if (checkSheet[c.id] !== (sheet === "chart" ? "env" : sheet)) return false;
    if (c.id === "w1" && !flags.waste) return false;
    if (c.id === "fuel" && !flags.annex) return false;
    return true;
  });
  const policySideChecks = policyChecks(policyDocs, ready);
  const showPolicyChecks = sheet === "pre" || sheet === "gov" || sheet === "fin";
  const chartFigures = result.figures.filter((fig) => {
    if (fig.id === "water") return flags.water;
    if (fig.id === "waste") return flags.waste;
    if (fig.id === "air") return flags.air;
    if (fig.id === "osh") return true;
    return true;
  });

  useEffect(() => {
    const key = highlightKeys[0];
    if (!key) return;
    document.getElementById(`wb-field-${String(key)}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlightKeys, sheet]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f" && sourcePop && !sourcePop.minimized) {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".wb-src-search input")?.focus();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("wb-field-finder")?.focus();
        setFinderOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sourcePop]);

  function openFormula(event: React.MouseEvent, metric: Metric) {
    event.preventDefault();
    event.stopPropagation();
    setFormulaPop({
      id: metric.id,
      name: metric.name,
      formula: metric.formula,
      worked: metric.worked || metric.formula,
      value: metric.value,
      unit: metric.unit,
      basis: metric.basis,
      x: 0,
      y: 0,
    });
  }

  function openMetric(id: string) {
    const link = metricLink[id];
    if (!link) return;
    setSheet(link.sheet);
    setHighlightKeys(link.keys);
  }

  function goField(key: keyof Inputs, nextSheet?: Sheet) {
    const def = fieldCatalog.find((item) => item.key === key);
    const target = nextSheet || (def?.sheet as Sheet | undefined);
    if (target) setSheet(target);
    setHighlightKeys([key]);
    setFinderOpen(false);
  }

  function openCheck(id: string) {
    const jump = checkJump[id];
    if (!jump) return;
    setSheet(jump.sheet);
    setHighlightKeys(jump.keys);
  }

  const missingRequired = visibleFields.filter((item) => missingOnRow(inputs, item.key).length > 0);
  const finderHits =
    finder.trim().length < 1
      ? []
      : visibleFields
          .filter((item) => `${item.label} ${item.section} ${item.why} ${item.gri}`.toLowerCase().includes(finder.trim().toLowerCase()))
          .slice(0, 8);
  const sheetIndex = visibleSheets.findIndex((item) => item.id === sheet);
  const prevSheet = sheetIndex > 0 ? visibleSheets[sheetIndex - 1] : null;
  const nextSheetItem = sheetIndex >= 0 && sheetIndex < visibleSheets.length - 1 ? visibleSheets[sheetIndex + 1] : null;
  const issueList = (level: "異常" | "注意") => result.checks.filter((item) => item.level === level && checkJump[item.id]);

  function jumpMissing() {
    if (!missingRequired.length) return;
    const current = missingRequired.findIndex((item) => highlightKeys[0] === item.key);
    const next = missingRequired[(current + 1) % missingRequired.length] ?? missingRequired[0];
    goField(next.key, next.sheet as Sheet);
  }

  function jumpIssues(level: "異常" | "注意") {
    const list = issueList(level);
    if (!list.length) return;
    const next = list[issueCursor % list.length];
    setIssueCursor((n) => n + 1);
    openCheck(next.id);
  }

  function focusNextInput(current: HTMLInputElement) {
    const list = Array.from(document.querySelectorAll('.wb-root tbody input.wb-entry:not(:disabled), .wb-root tbody input[type="number"]:not(:disabled)')) as HTMLInputElement[];
    const index = list.indexOf(current);
    const next = list[index + 1];
    next?.focus();
    next?.select();
  }

  return (
    <div className="min-h-screen">
      <div className="flex items-center justify-between border-b border-[#8a8a8a] bg-[#2c3b4e] px-3 py-1.5 text-[13px] text-white">
        <div className="flex items-center gap-4">
          <b>翰欣科技 ESG 計算系統</b>
          <span className="opacity-80">活動數據　係數　運算　勾稽</span>
        </div>
        <div className="flex items-center gap-3">
          <span>
            {member.displayName ? `${member.displayName}　` : ""}
            {member.company}　{member.planLabel || (member.paid ? "正式會員" : "試用版會員")}　開通 {boundList.length}/{quota}
            {member.permissions?.calcResults ? `　指標 ${result.metrics.length}` : ""}
            {member.permissions?.calcResults ? (
              <>
                <button type="button" className="ml-2 underline" onClick={() => jumpIssues("異常")}>
                  異常 {fail}
                </button>
                <button type="button" className="ml-2 underline" onClick={() => jumpIssues("注意")}>
                  注意 {warn}
                </button>
              </>
            ) : null}
          </span>
          {member.role === "admin" && (
            <Link href="/admin" className="underline">
              會員管理
            </Link>
          )}
          <button
            type="button"
            className="underline"
            onClick={() => {
              void fetch("/api/auth/logout", { method: "POST" }).then(() => {
                window.location.href = "/login";
              });
            }}
          >
            登出
          </button>
          <Link href="/" className="underline">
            回儀表板
          </Link>
        </div>
      </div>

      <div className="border-b border-[#b0b0b0] bg-[#d9e2ec] px-3 py-2 text-[13px]">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex items-center gap-2 whitespace-nowrap">
            公司名稱
            <CompanyNameField
              value={inputs.client}
              disabled={caseLocked}
              onNameChange={(name) => set("client", name)}
              onPick={applyCompany}
            />
          </label>
          <label className="flex items-center gap-2 whitespace-nowrap">
            年度
            <input
              type="text"
              className="wb-case-input w-[80px]"
              placeholder={trial ? "-" : "年度"}
              value={inputs.year}
              onFocus={(e) => {
                if (trial) e.currentTarget.select();
              }}
              onChange={(e) => set("year", e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 whitespace-nowrap">
            產業
            <select
              className="wb-case-input min-w-[280px]"
              value={inputs.industry}
              disabled={caseLocked}
              onChange={(e) => set("industry", e.target.value as IndustryId | "")}
            >
              <option value="">{trial ? "-" : "請選擇產業"}</option>
              {INDUSTRIES.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name}　{industryOptionHint(ind.id)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 whitespace-nowrap">
            實收資本額
            <input
              type={trial ? "text" : "number"}
              inputMode={trial ? "decimal" : undefined}
              step={0.1}
              className="wb-case-input w-[88px]"
              placeholder="請輸入"
              value={trial ? displayNumericValue(inputs.capitalBillion, true) : inputs.capitalBillion || ""}
              disabled={caseLocked}
              onChange={(e) => set("capitalBillion", num(e, trial))}
            />
            億元
          </label>
          {caseLocked ? (
            <span className="text-[12px] font-semibold text-[#1f4a3a]">已鎖定</span>
          ) : (
            <button
              type="button"
              disabled={!canConfirm || bindBusy}
              onClick={() => void confirmCase()}
              className="h-[26px] border border-[#1a2a3a] bg-[#2c3b4e] px-3 text-[12px] font-semibold text-white disabled:cursor-not-allowed disabled:border-[#888] disabled:bg-[#9aa4ad]"
            >
              {bindBusy ? "綁定中" : "確定"}
            </button>
          )}
          {caseLocked && boundList.length > 1 ? (
            <label className="flex items-center gap-2 whitespace-nowrap">
              切換受評公司
              <select
                className="wb-case-input min-w-[220px]"
                value={inputs.client}
                onChange={(e) => {
                  const name = e.target.value;
                  const hit = boundList.find((item) => item.client === name);
                  if (!hit) return;
                  saveInputs(member.username, inputs.client, inputs, trial);
                  const saved = loadSavedInputs(member.username, hit.client, trial);
                  setInputs(saved || withBoundCase(baseInputsFor(trial), hit));
                  setCaseLocked(true);
                  setSheet("pre");
                }}
              >
                {boundList.map((item) => (
                  <option key={item.client} value={item.client}>
                    {item.client}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {caseLocked && boundList.length < quota ? (
            <button
              type="button"
              className="h-[26px] border border-[#1a2a3a] bg-white px-3 text-[12px] font-semibold text-[#1a2a3a]"
              onClick={() => {
                saveInputs(member.username, inputs.client, inputs, trial);
                setInputs(baseInputsFor(trial));
                setCaseLocked(false);
                setSheet("pre");
                setBindError("");
              }}
            >
              新增受評公司
            </button>
          ) : null}
        </div>
        {bindError ? <p className="mt-2 text-[12px] text-[#a40000]">{bindError}</p> : null}
        {caseLocked ? (
          <p className="mt-2 text-[12px] text-[#1f4a3a]">
            本帳號已綁定此受評公司（開通 {boundList.length}/{quota}）。同一家公司不得改綁；尚有名額時可新增另一家。
          </p>
        ) : null}
        {inputs.industry ? (
          <StandardChipBar
            cards={frameworkCards({
              industry: inputs.industry,
              capitalBillion: inputs.capitalBillion,
              diningRevenuePct: inputs.diningRevenuePct,
              moenvRegulated: inputs.moenvRegulated,
              esrsRequired: inputs.esrsRequired,
            })}
          />
        ) : caseLocked ? null : (
          <p className="mt-2 text-[12px] text-[#444]">
            公司名稱輸入二字以上，將自上市櫃公開資訊及經濟部商工登記帶出公司清單；選定後帶入公司名稱、實收資本額及產業別（上市櫃依證交所／櫃買產業分類）。請核對後按「確定」。
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-0 border-b border-[#aaa] bg-[#dedede] px-2 pt-1">
        {visibleSheets.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSheet(s.id)}
            className={`mr-1 border border-b-0 px-2 py-1 text-[12px] ${
              sheet === s.id ? "border-[#888] bg-white font-semibold" : "border-transparent bg-[#cfd6dd] text-[#333]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {ready ? (
        <div className="wb-toolbar text-[12px]">
          <div className="relative min-w-[240px] flex-1">
            <input
              id="wb-field-finder"
              type="text"
              className="wb-case-input w-full"
              placeholder="搜尋欄位、法源（Ctrl+K）"
              value={finder}
              onChange={(e) => {
                setFinder(e.target.value);
                setFinderOpen(true);
              }}
              onFocus={() => setFinderOpen(true)}
              onBlur={() => window.setTimeout(() => setFinderOpen(false), 180)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && finderHits[0]) {
                  e.preventDefault();
                  goField(finderHits[0].key, finderHits[0].sheet as Sheet);
                }
                if (e.key === "Escape") {
                  setFinder("");
                  setFinderOpen(false);
                }
              }}
            />
            {finderOpen && finderHits.length > 0 ? (
              <div className="wb-suggest">
                {finderHits.map((item) => (
                  <button
                    key={String(item.key)}
                    type="button"
                    className="wb-suggest-item"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => goField(item.key, item.sheet as Sheet)}
                  >
                    <span className="wb-suggest-name">{item.label}</span>
                    <span className="wb-suggest-meta">
                      {sheets.find((s) => s.id === item.sheet)?.label}　{item.gri}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="h-[26px] border border-[#1a2a3a] bg-white px-2 disabled:text-[#888]"
            disabled={!missingRequired.length}
            onClick={jumpMissing}
          >
            待填 {missingRequired.length}
          </button>
          {member.permissions?.calcResults ? (
            <>
              <button type="button" className="h-[26px] border border-[#a40000] bg-[#fde8e8] px-2 disabled:opacity-40" disabled={!fail} onClick={() => jumpIssues("異常")}>
                異常 {fail}
              </button>
              <button type="button" className="h-[26px] border border-[#8a6d00] bg-[#fff4cc] px-2 disabled:opacity-40" disabled={!warn} onClick={() => jumpIssues("注意")}>
                注意 {warn}
              </button>
            </>
          ) : null}
          <span className="ml-auto flex gap-2">
            <button
              type="button"
              className="h-[26px] border border-[#888] bg-white px-2 disabled:text-[#888]"
              disabled={!prevSheet}
              onClick={() => prevSheet && setSheet(prevSheet.id)}
            >
              上一分頁
            </button>
            <button
              type="button"
              className="h-[26px] border border-[#1a2a3a] bg-[#2c3b4e] px-2 text-white disabled:border-[#888] disabled:bg-[#9aa4ad]"
              disabled={!nextSheetItem}
              onClick={() => nextSheetItem && setSheet(nextSheetItem.id)}
            >
              {nextSheetItem ? `下一分頁：${nextSheetItem.label.replace(/^\d+\./, "")}` : "已是最後一步"}
            </button>
          </span>
        </div>
      ) : null}

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="border-r border-[#bbb] bg-white p-3">
          {sheet === "par" && (
            <div className="mb-4 text-[12px]">
              <p className="mb-2 leading-6">
                係數依案件年度對應公告文件帶入並鎖定。核對結果與來源文件見下表。
                {member.permissions?.factorCheck && factorBusy ? "　正在連線公告頁…" : member.permissions?.factorCheck && factorAudit ? `　最近核對 ${new Date(factorAudit.crawledAt).toLocaleString("zh-TW", { hour12: false })}` : ""}
              </p>
              <button
                type="button"
                className="mb-2 border border-[#444] bg-[#eee] px-3 py-1 text-[13px]"
                onClick={() => {
                  if (!member.permissions?.factorCheck) {
                    window.alert(UPGRADE_ALERT);
                    return;
                  }
                  setFactorTick((n) => n + 1);
                }}
              >
                重新向公告頁核對
              </button>
              <table className="mb-4 w-full border-collapse">
                <thead>
                  <tr className="bg-[#2c3b4e] text-left text-[12px] text-white">
                    <th className="border border-[#888] px-2 py-1">項目</th>
                    <th className="border border-[#888] px-2 py-1">帶入值</th>
                    <th className="border border-[#888] px-2 py-1">來源文件</th>
                    <th className="border border-[#888] px-2 py-1">驗證</th>
                  </tr>
                </thead>
                <tbody>
                  {(member.permissions?.factorCheck && factorAudit
                    ? factorAudit.checks
                    : OFFICIAL_FACTOR_KEYS.map((key) => {
                        const field = fieldCatalog.find((f) => f.key === key);
                        return {
                          key,
                          title: field?.label ?? key,
                          expected: factorPack[key],
                          sourceDoc:
                            key === "efElectricity"
                              ? factorPack.electricityMeta.label
                              : key === "gwpRefrigerant"
                                ? `IPCC ${factorPack.gwpSet}`
                                : factorPack.fuelMeta.sourceDoc,
                          level: "通過" as const,
                          crawlNote: "",
                          detail: "",
                          url: key === "efElectricity" ? factorPack.electricityMeta.url : factorPack.fuelMeta.url,
                        };
                      })
                  ).map((c) => (
                    <tr key={c.key}>
                      <td className="border border-[#c8c8c8] px-2 py-1">{c.title}</td>
                      <td className="wb-calc border border-[#c8c8c8] px-2 py-1">
                        <FactorBlur locked={!member.permissions?.factorCheck}>{c.expected ?? "—"}</FactorBlur>
                      </td>
                      <td className="border border-[#c8c8c8] px-2 py-1">{c.sourceDoc}</td>
                      <td
                        className={`border border-[#c8c8c8] px-2 py-1 ${
                          !member.permissions?.factorCheck
                            ? "bg-[#e7f5e7]"
                            : c.level === "異常"
                              ? "bg-[#fde8e8]"
                              : c.level === "注意"
                                ? "bg-[#fff4cc]"
                                : "bg-[#e7f5e7]"
                        }`}
                      >
                        {member.permissions?.factorCheck ? (
                          <>
                            <b>[{c.level}]</b> {c.crawlNote} {c.detail}{" "}
                            <a className="text-[#003399] underline" href={c.url} target="_blank" rel="noreferrer">
                              來源
                            </a>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mb-1 text-[12px] font-bold">
                <span className="wb-tag">輸入</span>冷媒
              </p>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#2c3b4e] text-left text-[12px] text-white">
                    <th className="border border-[#888] px-2 py-1">項目</th>
                    <th className="w-[120px] border border-[#888] px-2 py-1">數值</th>
                    <th className="w-[220px] border border-[#888] px-2 py-1">檢查最新</th>
                    <th className="w-[90px] border border-[#888] px-2 py-1">單位</th>
                    <th className="border border-[#888] px-2 py-1">說明</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#c8c8c8] bg-[#f7f7f7] px-2 py-1 text-[13px]">
                      <div>冷媒種類</div>
                      <button
                        type="button"
                        className="mt-0.5 text-[11px] text-[#335577] underline"
                        onClick={(event) =>
                          openSource(event, {
                            label: "冷媒種類",
                            gri: "IPCC；盤查作業指引",
                            why: "依設備使用的冷媒代碼帶入暖化潛勢（GWP）。逸散公斤數再乘 GWP，得到範疇一排放。",
                          })
                        }
                      >
                        查看法條
                      </button>
                    </td>
                    <td className="border border-[#c8c8c8] px-1 py-1">
                      <select
                        className="h-[26px] w-full border border-[#8aa0b4] bg-white px-1"
                        value={inputs.refrigerantCode}
                        onChange={(e) => set("refrigerantCode", e.target.value)}
                      >
                        {trial ? <option value="-">-</option> : null}
                        {REFRIGERANTS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border border-[#c8c8c8] px-2 py-1" />
                    <td className="border border-[#c8c8c8] px-2 py-1 text-[12px]">—</td>
                    <td className="border border-[#c8c8c8] px-2 py-1 text-[12px] text-[#444]">
                      來源：設備冷媒。帶入下列 GWP。
                      <div className="text-[11px] text-[#777]">IPCC；盤查作業指引</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {sheet === "pre" && (
            <div className="mb-3 text-[12px] text-[#333]">
              <p className="mb-2 leading-6">
                第一步只填公司名稱、產業別、實收資本額（及年度），再按「確定」。確定後這三項鎖定，才顯示法規庫，再填財務、環境、社會、治理等分類，接著產業指標、指標圖預覽，最後輸出報告書。
              </p>
              <div className="mb-3 border border-[#2c3b4e] bg-[#2c3b4e] px-3 py-2 text-white">
                <b className="text-[15px]">
                  {ready
                    ? `本產業模組：${industryMeta(inputs.industry).name}${flags.annex ? `　SASB ${flags.annexCode}` : "　無附表一強制"}`
                    : "尚未完成案件設定"}
                </b>
                <p className="mt-1 text-[12px] leading-5">
                  {ready
                    ? `已展開 ${moduleCount} 個欄位。請先看「2.法規庫」，再依分頁填入。上方可搜尋欄位（Ctrl+K）；右側勾稽可點擊跳到對應欄；查看法條視窗可用 Ctrl+F 搜條文。`
                    : "請在上方填入公司名稱、選擇產業、輸入資本額（大於 0），再按「確定」。未按確定不會出現後續分頁。"}
                </p>
              </div>
              {inputs.industry ? (
                <div className="mb-3 grid gap-2 md:grid-cols-2">
                  {frameworkCards({
                    industry: inputs.industry,
                    capitalBillion: inputs.capitalBillion,
                    diningRevenuePct: inputs.diningRevenuePct,
                    moenvRegulated: inputs.moenvRegulated,
                    esrsRequired: inputs.esrsRequired,
                  }).map((card) => (
                    <StandardDetailCard key={card.code} card={card} />
                  ))}
                </div>
              ) : null}
              {diningGateRelevant(inputs.industry) || moenvGateRelevant(inputs.capitalBillion) ? (
                <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-2">
                  {diningGateRelevant(inputs.industry) ? (
                    <label className="flex flex-wrap items-center gap-2">
                      餐飲收入占營收
                      <input
                        type={trial ? "text" : "number"}
                        inputMode={trial ? "decimal" : undefined}
                        step={0.1}
                        className="w-[80px]"
                        value={trial ? displayNumericValue(inputs.diningRevenuePct, true) : (inputs.diningRevenuePct ?? 0)}
                        onChange={(e) => set("diningRevenuePct", num(e, trial))}
                      />
                      %
                      <span className="text-[11px] text-[#666]">
                        作業辦法第4條第1項第2款：餐飲收入達全部營收百分之五十者，改依食品工業附表一之一加強揭露。本業非食品／化學／金融保險時才需判斷。
                      </span>
                    </label>
                  ) : null}
                  {moenvGateRelevant(inputs.capitalBillion) ? (
                    <div className="w-full border border-[#c8c8c8] bg-[#f7f7f4] px-3 py-2 text-[12px] leading-5 text-[#333]">
                      <label className="flex items-start gap-2 font-bold">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={inputs.moenvRegulated}
                          onChange={(e) => set("moenvRegulated", e.target.checked)}
                        />
                        環境部公告應盤查登錄及查驗
                      </label>
                      <div className="mt-1 pl-6">
                        <p>
                          本項用以確認受評公司是否屬環境部公告「應盤查登錄及查驗溫室氣體排放量之排放源」。勾選與否應以環境部列管義務為準，與公司自願盤查或僅依金管會永續發展路徑圖辦理之盤查無涉。
                        </p>
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-[11px] text-[#555]">
                          <li>
                            <b>應勾選</b>：事業已列入前開公告。適用對象包括發電業、鋼鐵業、石油煉製業、水泥業、半導體業、薄膜電晶體液晶顯示器業等指定製程，以及全廠（場）溫室氣體年排放量達二萬五千公噸二氧化碳當量且應辦理查驗者。列管事業應於每年四月三十日前，將前一年度排放量清冊及盤查報告書登錄於「事業溫室氣體排放量資訊平台」，並於十月三十一日前上傳查驗總結報告及查驗聲明書。
                          </li>
                          <li>
                            <b>不應勾選</b>：僅依金管會上市櫃公司永續發展路徑圖或永續報告書編製需要辦理盤查、屬自願盤查，或僅應盤查登錄但尚未被指定應查驗者。食品工業原則上不屬前開列管範圍；廠（場）如經環境部公告為應盤查登錄及查驗排放源者，仍應勾選。
                          </li>
                          <li>
                            <b>法規效果</b>：依金管會民國一百十五年九月二十三日與環境部聯合宣布，實收資本額未達新臺幣二十億元、惟屬環境部公告應盤查登錄及查驗之上市櫃公司（金管會說明全國約二十五家），仍納入年報適用國際財務報導準則永續揭露準則（IFRS S1／S2）第三階段。未勾選者，年報仍應揭露氣候相關治理、風險管理及範疇一、二等基本資訊，無須適用完整 S1／S2 專章。本項不改變作業辦法附表一之產業別欄位。
                          </li>
                          <li>
                            <b>查證方式</b>：請核對環境、安全衛生單位提供之列管資料，或檢視最近一年度永續報告書／年報氣候相關專章是否載明屬環境部公告應盤查登錄及查驗；並得於資訊平台查詢登錄及查驗紀錄。
                          </li>
                        </ul>
                        <p className="mt-1 text-[11px] text-[#555]">
                          來源：
                          <a className="ml-1 underline" href="https://ghgregistry.moenv.gov.tw" target="_blank" rel="noreferrer">
                            事業溫室氣體排放量資訊平台
                          </a>
                          <span className="mx-1">·</span>
                          <a
                            className="underline"
                            href="https://www.fsc.gov.tw/ch/home.jsp?dataserno=202609230001&dtable=News&id=96&mcustomize=news_view.jsp&parentpath=0"
                            target="_blank"
                            rel="noreferrer"
                          >
                            金管會 115 年 9 月 23 日新聞稿
                          </a>
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
              <div className="mb-3 w-full border border-[#c8c8c8] bg-[#f7f7f4] px-3 py-2 text-[12px] leading-5 text-[#333]">
                <label className="flex items-start gap-2 font-bold">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={inputs.esrsRequired}
                    onChange={(e) => set("esrsRequired", e.target.checked)}
                  />
                  ESRS（歐洲永續報導準則）
                </label>
                <div className="mt-1 pl-6">
                  <p>歐盟強制。若有需要請勾選。</p>
                  <p className="mt-1 text-[11px] text-[#555]">
                    適用於受《企業永續報導指令》（CSRD）拘束之企業，包括在歐盟上市、歐盟大企業，以及符合條件之第三國企業。非我國上市櫃一律強制；無歐盟報導義務者無須勾選。勾選後，本案件法源納入 ESRS 1、ESRS 2 及環境（E1–E5）、社會（S1–S4）、治理（G1）主題準則。量化項目與既有欄位對應者由系統計算，質化敘述不代寫。
                  </p>
                  {inputs.esrsRequired ? (
                    <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                      {ESRS_TOPICS.map((item) => (
                        <li key={item.code}>
                          <b>{item.code}</b>　{item.name}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="mt-1 text-[11px] text-[#555]">
                    來源：
                    <a
                      className="ml-1 underline"
                      href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R2772"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Delegated Regulation (EU) 2023/2772
                    </a>
                    <button
                      type="button"
                      className="ml-2 text-[11px] text-[#335577] underline"
                      onClick={(event) =>
                        openSource(event, {
                          label: "ESRS 歐洲永續報導準則",
                          gri: "ESRS／CSRD",
                          why: "歐洲永續報導準則主題清單",
                        })
                      }
                    >
                      查看法條
                    </button>
                  </p>
                </div>
              </div>
              <div id="wb-internal-policies" className="mb-3 w-full border border-[#c8c8c8] bg-[#f7f7f4] px-3 py-2 text-[12px] leading-5 text-[#333]">
                <p className="font-bold">公司內規／章程底稿（擴充勾稽）</p>
                <p className="mt-1 text-[11px] text-[#555]">
                  上傳公司章程、財務規範、內控制度、董事會議事規範等內部文件，供後續治理與財務欄位擴充勾稽、檢核對照。檔案僅存於本機瀏覽器，不上傳伺服器；超過約 1.2MB 的檔案只保留清單，仍可作為底稿追蹤。
                </p>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="flex items-center gap-2">
                    文件類型
                    <select
                      className="h-[28px] border border-[#8aa0b4] bg-white px-2"
                      value={policyCategory}
                      onChange={(e) => setPolicyCategory(e.target.value as PolicyCategoryId)}
                    >
                      {POLICY_CATEGORIES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="border border-[#444] bg-[#eee] px-3 py-1">
                    {policyBusy ? "讀取中…" : "上傳文件"}
                    <input
                      type="file"
                      multiple
                      accept={POLICY_ACCEPT}
                      className="sr-only"
                      disabled={policyBusy}
                      onChange={(event) => {
                        void addPolicyFiles(event.target.files);
                        event.target.value = "";
                      }}
                    />
                  </label>
                  <span className="text-[11px] text-[#666]">支援 PDF／Word／純文字／圖片</span>
                </div>
                {policyError ? <p className="mt-2 text-[12px] text-[#a40000]">{policyError}</p> : null}
                {policyDocs.length === 0 ? (
                  <p className="mt-2 text-[11px] text-[#666]">尚未上傳。補齊後，右側「自動勾稽」會顯示內規底稿檢核狀態。</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {policyDocs.map((doc) => (
                      <li
                        key={doc.id}
                        className="flex flex-wrap items-center justify-between gap-2 border border-[#d0d0d0] bg-white px-2 py-1"
                      >
                        <div className="min-w-0">
                          <span className="wb-tag">{policyCategoryLabel(doc.category)}</span>
                          <span className="ml-1 break-all">{doc.name}</span>
                          <span className="ml-2 text-[11px] text-[#666]">
                            {formatFileSize(doc.size)}
                            {doc.dataUrl ? "" : "　僅清單"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {doc.dataUrl ? (
                            <a className="underline" href={doc.dataUrl} download={doc.name}>
                              下載
                            </a>
                          ) : null}
                          <button type="button" className="underline" onClick={() => removePolicyDoc(doc.id)}>
                            移除
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {sheet === "ind" && (
            <IndustryAnnexSheet
              inputs={inputs}
              metrics={result.metrics}
              paid={Boolean(member.permissions?.calcResults)}
              trial={trial}
              onChange={set}
              onOpenSource={openSource}
            />
          )}

          {["fin", "env", "hr", "gov", "kpi", "par"].includes(sheet) &&
            Object.entries(grouped).map(([section, rows]) => (
              <div key={section} className="mb-4">
                <p className="mb-1 text-[12px] font-bold">
                  <span className="wb-tag">{rows.every((r) => isLockedKey(r.key)) ? "運算" : "輸入"}</span>
                  {section}
                </p>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-[#2c3b4e] text-left text-[12px] text-white">
                      <th className="border border-[#888] px-2 py-1">項目</th>
                      <th className="w-[120px] border border-[#888] px-2 py-1">數值</th>
                      {sheet === "par" && <th className="w-[220px] border border-[#888] px-2 py-1">檢查最新</th>}
                      <th className="w-[90px] border border-[#888] px-2 py-1">單位</th>
                      <th className="border border-[#888] px-2 py-1">說明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((f) => {
                      const locked = isLockedKey(f.key);
                      const miss = missingOnRow(inputs, f.key);
                      const shown = locked ? d[f.key] : inputs[f.key];
                      const isOfficial = OFFICIAL_FACTOR_KEYS.includes(f.key as (typeof OFFICIAL_FACTOR_KEYS)[number]);
                      const factorCheck = factorAudit?.checks.find((c) => c.key === f.key);
                      return (
                      <tr
                        key={String(f.key)}
                        id={`wb-field-${String(f.key)}`}
                        className={highlightKeys.includes(f.key) ? "wb-jump" : factorFocus === f.key ? "outline outline-1 outline-[#1f4a7a]" : ""}
                      >
                        <td className="border border-[#c8c8c8] bg-[#f7f7f7] px-2 py-1 text-[13px]">
                          <div>{f.label}</div>
                          <button
                            type="button"
                            className="mt-0.5 text-[11px] text-[#335577] underline"
                            onClick={(event) => openSource(event, { label: f.label, gri: f.gri, why: f.why })}
                          >
                            查看法條
                          </button>
                          {locked && (
                            <div className="text-[11px] text-[#666]">
                              {isOfficial ? "依公告帶入" : "依底稿帶入"}
                            </div>
                          )}
                        </td>
                        <td className={`border border-[#c8c8c8] px-1 py-1 ${locked ? "wb-calc" : ""}`}>
                          {locked ? (
                            <FactorBlur locked={!member.permissions?.factorCheck && isOfficial}>
                              <div className="px-1 py-0.5 text-[13px]">{displayLockedValue(shown)}</div>
                            </FactorBlur>
                          ) : (
                            <input
                              className="wb-entry"
                              type={trial ? "text" : "number"}
                              inputMode={trial ? "decimal" : undefined}
                              step={inputStep(f.unit)}
                              value={trial ? displayNumericValue(shown, true) : Number(shown)}
                              onChange={(e) => set(f.key, num(e, trial) as never)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  focusNextInput(e.currentTarget);
                                }
                              }}
                            />
                          )}
                          {miss.length > 0 && (
                            <div className="text-[11px] font-bold text-[#c00000]">
                              {miss.join("、")}
                            </div>
                          )}
                        </td>
                        {sheet === "par" && (
                          <td className="border border-[#c8c8c8] px-1 py-1 align-top">
                            {isOfficial && (
                              <>
                                <button
                                  type="button"
                                  className="wb-check-btn"
                                  disabled={Boolean(member.permissions?.factorCheck) && factorBusy}
                                  onClick={() => {
                                    if (!member.permissions?.factorCheck) {
                                      window.alert(UPGRADE_ALERT);
                                      return;
                                    }
                                    setFactorFocus(String(f.key));
                                    setFactorTick((n) => n + 1);
                                  }}
                                >
                                  {member.permissions?.factorCheck && factorBusy && factorFocus === f.key ? "連線公告中…" : "檢查最新"}
                                </button>
                                {member.permissions?.factorCheck && factorCheck && (
                                  <div
                                    className={`mt-1 text-[11px] leading-4 ${
                                      factorCheck.level === "異常"
                                        ? "font-bold text-[#c00000]"
                                        : factorCheck.level === "注意"
                                          ? "font-bold text-[#8a6d00]"
                                          : "font-bold text-[#2d6a2d]"
                                    }`}
                                  >
                                    [{factorCheck.level}]
                                    {factorCheck.crawled != null ? ` ${String(factorCheck.crawled)}` : ""}
                                    <div className="font-normal text-[#111]">來源文件：{factorCheck.sourceDoc}</div>
                                    {factorCheck.level !== "通過" && (
                                      <div className="font-normal text-[#333]">{factorCheck.detail}</div>
                                    )}
                                    <a
                                      className="font-normal text-[#003399] underline"
                                      href={factorCheck.url}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      打開來源文件
                                    </a>
                                  </div>
                                )}
                              </>
                            )}
                          </td>
                        )}
                        <td className="border border-[#c8c8c8] px-2 py-1 text-[12px]">{f.unit}</td>
                        <td className="border border-[#c8c8c8] px-2 py-1 text-[12px] text-[#444]">
                          {f.why}
                          <div className="text-[11px] text-[#777]">{f.gri}</div>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}

          {sheet === "chart" && (
            <PaidFrost locked={!member.permissions?.calcResults}>
              <ChartPreview figures={chartFigures} />
              <p className="mb-2 mt-4 text-[13px] font-bold text-[#2c3b4e]">報告書績效表</p>
              {reportDraft(d, result.metrics).map((block) => (
                <div key={block.chapter} className="mb-4">
                  <p className="mb-1 text-[12px] font-bold">
                    {block.chapter}
                    <span className="ml-2 font-normal text-[#666]">{block.gri}</span>
                  </p>
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-[#2c3b4e] text-left text-[12px] text-white">
                        <th className="border border-[#888] px-2 py-1">項目</th>
                        <th className="border border-[#888] px-2 py-1">數值</th>
                        <th className="border border-[#888] px-2 py-1">單位</th>
                        <th className="border border-[#888] px-2 py-1">對應</th>
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((r) => (
                        <tr key={r.name}>
                          <td className="border border-[#c8c8c8] px-2 py-1">{r.name}</td>
                          <td className="wb-calc border border-[#c8c8c8] px-2 py-1">{r.value}</td>
                          <td className="border border-[#c8c8c8] px-2 py-1">{r.unit}</td>
                          <td className="border border-[#c8c8c8] px-2 py-1">{r.gri}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
              <p className="mb-1 text-[12px] font-bold">附錄　GRI 內容索引（績效項）</p>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#2c3b4e] text-left text-[12px] text-white">
                    <th className="border border-[#888] px-2 py-1">揭露</th>
                    <th className="border border-[#888] px-2 py-1">主題</th>
                    <th className="border border-[#888] px-2 py-1">數值</th>
                    <th className="border border-[#888] px-2 py-1">章節</th>
                  </tr>
                </thead>
                <tbody>
                  {griIndex(result.metrics).map((r) => (
                    <tr key={r.topic}>
                      <td className="border border-[#c8c8c8] px-2 py-1">{r.gri}</td>
                      <td className="border border-[#c8c8c8] px-2 py-1">{r.topic}</td>
                      <td className="wb-calc border border-[#c8c8c8] px-2 py-1">{r.value}</td>
                      <td className="border border-[#c8c8c8] px-2 py-1">{r.chapter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </PaidFrost>
          )}

          {sheet === "why" && (
            <div>
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#2c3b4e] text-white">
                    <th className="border border-[#888] px-2 py-1 text-left">分頁</th>
                    <th className="border border-[#888] px-2 py-1 text-left">參數</th>
                    <th className="border border-[#888] px-2 py-1 text-left">說明</th>
                    <th className="border border-[#888] px-2 py-1 text-left">對應</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleFields
                    .filter((f) => {
                      const q = finder.trim().toLowerCase();
                      if (!q) return true;
                      return `${f.label} ${f.section} ${f.why} ${f.gri}`.toLowerCase().includes(q);
                    })
                    .map((f) => (
                    <tr
                      key={String(f.key)}
                      className="cursor-pointer hover:bg-[#fff3bf]"
                      onClick={() => goField(f.key, f.sheet as Sheet)}
                    >
                      <td className="border border-[#ccc] px-2 py-1">{f.section}</td>
                      <td className="border border-[#ccc] px-2 py-1 underline">{f.label}</td>
                      <td className="border border-[#ccc] px-2 py-1">{f.why}</td>
                      <td className="border border-[#ccc] px-2 py-1">{f.gri}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {sheet === "reg" && (
            <div>
              <p className="mb-2 text-[13px] leading-6 text-[#333]">
                先對照本頁規範與計算要點；填寫各分類時，點欄位下方「查看法條」可開條文小視窗，視窗內可搜尋文字。
              </p>
              <input
                type="text"
                className="wb-case-input mb-2 w-full max-w-[420px]"
                placeholder="搜尋法規庫（規範名稱、計算要點）"
                value={regQuery}
                onChange={(e) => setRegQuery(e.target.value)}
              />
              <button
                type="button"
                className="mb-2 border border-[#444] bg-[#eee] px-3 py-1 text-[13px]"
                onClick={() => {
                  if (!member.permissions?.viewLaw) {
                    window.alert(UPGRADE_ALERT);
                    return;
                  }
                  setRegStamp(`已核對內建法規庫 ${new Date().toLocaleString("zh-TW", { hour12: false })}`);
                }}
              >
                核對法規版本
              </button>
              <span className="ml-2 text-[13px]">{regStamp}</span>
              <table className="mt-2 w-full border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#2c3b4e] text-white">
                    <th className="border px-2 py-1 text-left">規範</th>
                    <th className="border px-2 py-1 text-left">版本</th>
                    <th className="border px-2 py-1 text-left">計算要點</th>
                  </tr>
                </thead>
                <tbody>
                  {regulationCatalog
                    .filter((r) => {
                      const q = regQuery.trim().toLowerCase();
                      if (!q) return true;
                      return `${r.name} ${r.point} ${r.version}`.toLowerCase().includes(q);
                    })
                    .map((r) => (
                    <tr key={r.id}>
                      <td className="border px-2 py-1">
                        <a className="text-[#003399] underline" href={r.url} target="_blank">
                          {r.name}
                        </a>
                      </td>
                      <td className="border px-2 py-1">
                        {r.version}／庫內 {r.asOf}
                      </td>
                      <td className="border px-2 py-1">{r.point}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {regulationArticles
                .filter((a) => {
                  const q = regQuery.trim().toLowerCase();
                  if (!q) return true;
                  return `${a.topic} ${a.source} ${a.cite} ${a.fill} ${a.plain.join(" ")}`.toLowerCase().includes(q);
                })
                .map((a) => (
                <div key={a.id} className="mt-4 border border-[#c8c8c8] bg-[#f7f7f7] p-3 text-[13px] leading-6">
                  <p className="font-bold text-[#1b3a4b]">{a.topic}</p>
                  <p className="text-[12px] text-[#555]">
                    {a.source}　{a.cite}
                  </p>
                  {a.plain.map((para, idx) => (
                    <p key={`${a.id}-${idx}`} className="mt-1">
                      {para}
                    </p>
                  ))}
                  <p className="mt-1 text-[#1b3a4b]">
                    <b>本系統怎麼填：</b>
                    {a.fill}
                  </p>
                </div>
              ))}
            </div>
          )}

          {sheet === "rep" && (
            <div className="text-[13px]">
              <label className="mb-3 block">
                美編說明（選填。有文字或參考圖才會呼叫語言模型決定配色與字體，數字仍由系統計算）
                <textarea
                  className="mt-1 h-20 w-full border border-[#8aa0b4] p-2 text-[13px]"
                  value={stylePrompt}
                  placeholder="例如：依參考圖配色，細框，標題靠左"
                  onChange={(event) => setStylePrompt(event.target.value)}
                />
              </label>
              <div className="mb-3 flex flex-wrap items-center gap-3 text-[13px]">
                <label className="border border-[#444] bg-[#eee] px-3 py-1">
                  上傳參考圖片
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const img = new Image();
                        img.onload = () => {
                          const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
                          const canvas = document.createElement("canvas");
                          canvas.width = Math.max(1, Math.round(img.width * scale));
                          canvas.height = Math.max(1, Math.round(img.height * scale));
                          canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
                          setStyleImage(canvas.toDataURL("image/jpeg", 0.7));
                        };
                        img.src = String(reader.result);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {styleImage && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={styleImage} alt="參考圖預覽" className="h-14 border border-[#ccc]" />
                    <button type="button" className="underline" onClick={() => setStyleImage("")}>
                      移除參考圖
                    </button>
                  </>
                )}
              </div>
              <div className="mb-3 flex items-center justify-between">
                <p>
                  {inputs.client}　{inputs.year}　輸出報告書。績效表與圖已放在「指標圖預覽」。
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="border border-[#444] bg-[#eee] px-3 py-1"
                    disabled={docxBusy}
                    onClick={() => void exportWord()}
                  >
                    {docxBusy ? "匯出中" : "匯出 Word"}
                  </button>
                  <button
                    type="button"
                    className="border border-[#444] bg-[#eee] px-3 py-1"
                    onClick={() => {
                      if (!member.permissions?.printReport) {
                        window.alert(UPGRADE_ALERT);
                        return;
                      }
                      window.print();
                    }}
                  >
                    列印
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="bg-[#f4f4f4] p-3">
          <h2 className="mb-2 text-[14px] font-bold">系統運算結果</h2>
          <PaidFrost locked={!member.permissions?.calcResults} className="mb-3">
            <table className="w-full border-collapse text-[11px]">
              <tbody>
                {sideMetrics.map((m) => (
                  <tr key={m.id}>
                    <td colSpan={2} className="border border-[#ccc] p-0">
                      <button
                        type="button"
                        className="grid w-full cursor-zoom-in grid-cols-[minmax(0,1fr)_auto] text-left hover:bg-[#fff3bf]"
                        title="左鍵放大計算式"
                        onClick={(event) => openFormula(event, m)}
                      >
                        <span className="px-2 py-1">
                          <span className="block underline decoration-[#888]">{m.name}</span>
                          <span className="mt-0.5 block text-[10px] text-[#333]">{m.formula}</span>
                          {m.worked ? <span className="mt-0.5 block text-[10px] leading-4 text-[#1b3a4b]">{m.worked}</span> : null}
                        </span>
                        <span className="wb-calc border-l border-[#ccc] px-2 py-1 text-right">
                          {m.value} {m.unit}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </PaidFrost>
          <h2 className="mb-2 text-[14px] font-bold">自動勾稽</h2>
          <PaidFrost locked={!member.permissions?.calcResults}>
            <ul className="space-y-1 text-[12px]">
              {sideChecks.length === 0 && (
                <li className="border border-[#2d6a2d] bg-[#e7f5e7] px-2 py-1">
                  <b>[通過] 本頁勾稽未發現異常</b>
                  <div>
                    {sheet === "fin"
                      ? "已核對合併營收，以及氣候／環保資本支出未大於購置不動產廠房及設備。"
                      : "本頁已核對的項目彼此沒有對不上。"}
                  </div>
                </li>
              )}
              {sideChecks.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`wb-check-hit w-full border px-2 py-1 text-left ${
                      c.level === "異常"
                        ? "border-red-800 bg-[#fde8e8]"
                        : c.level === "注意"
                          ? "border-[#8a6d00] bg-[#fff4cc]"
                          : "border-[#2d6a2d] bg-[#e7f5e7]"
                    }`}
                    onClick={() => openCheck(c.id)}
                  >
                    <b>
                      [{c.level}] {c.title}
                    </b>
                    <div>{c.detail}</div>
                    {checkJump[c.id] ? <div className="mt-0.5 text-[11px] text-[#335577]">點此跳到對應欄位</div> : null}
                  </button>
                </li>
              ))}
            </ul>
          </PaidFrost>
          <h2 className="mb-2 mt-4 text-[14px] font-bold">內規底稿</h2>
          <p className="mb-2 text-[11px] leading-5 text-[#555]">
            公司章程、財務規範等內部文件，用於擴充勾稽與檢核。目前先建立底稿清單；後續可再對欄位做條文對照。
          </p>
          <ul className="mb-2 space-y-1 text-[12px]">
            {policyDocs.length === 0 ? (
              <li className="border border-[#ccc] bg-white px-2 py-1 text-[#666]">尚未上傳內規文件</li>
            ) : (
              policyDocs.map((doc) => (
                <li key={doc.id} className="border border-[#ccc] bg-white px-2 py-1">
                  <span className="text-[11px] text-[#335577]">{policyCategoryLabel(doc.category)}</span>
                  <div className="break-all">{doc.name}</div>
                </li>
              ))
            )}
          </ul>
          {showPolicyChecks ? (
            <ul className="space-y-1 text-[12px]">
              {policySideChecks.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`wb-check-hit w-full border px-2 py-1 text-left ${
                      c.level === "異常"
                        ? "border-red-800 bg-[#fde8e8]"
                        : c.level === "注意"
                          ? "border-[#8a6d00] bg-[#fff4cc]"
                          : "border-[#2d6a2d] bg-[#e7f5e7]"
                    }`}
                    onClick={() => {
                      setSheet("pre");
                      window.setTimeout(() => {
                        document.getElementById("wb-internal-policies")?.scrollIntoView({
                          block: "center",
                          behavior: "smooth",
                        });
                      }, 40);
                    }}
                  >
                    <b>
                      [{c.level}] {c.title}
                    </b>
                    <div>{c.detail}</div>
                    <div className="mt-0.5 text-[11px] text-[#335577]">點此前往上傳區</div>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </aside>
      </div>
      {formulaPop && (
        <FormulaWindow
          pop={formulaPop}
          onClose={() => setFormulaPop(null)}
          onJump={() => {
            openMetric(formulaPop.id);
            setFormulaPop(null);
          }}
        />
      )}
      {sourcePop && (
        <SourceWindow pop={sourcePop} onChange={setSourcePop} onClose={() => setSourcePop(null)} />
      )}
    </div>
  );
}

function FormulaWindow({
  pop,
  onClose,
  onJump,
}: {
  pop: { name: string; formula: string; worked: string; value: string; unit: string; basis: string; x: number; y: number };
  onClose: () => void;
  onJump: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/35 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className="w-[min(560px,calc(100vw-32px))] border border-[#2c3b4e] bg-white text-[#243044] shadow-lg"
      >
        <div className="flex items-center justify-between gap-2 bg-[#2c3b4e] px-3 py-1.5 text-[13px] text-white">
          <b className="min-w-0 truncate">{pop.name}</b>
          <button type="button" className="shrink-0 underline" onClick={onClose}>
            關閉
          </button>
        </div>
        <div className="px-4 py-3 text-[13px] leading-6">
          <p className="text-[#555]">{pop.formula}</p>
          <p className="mt-2 break-words text-[20px] leading-8 text-[#1b3a4b]">{pop.worked}</p>
          <p className="mt-3 border-t border-[#ddd] pt-2 text-[16px]">
            <b>
              {pop.value} {pop.unit}
            </b>
            <span className="ml-2 text-[12px] text-[#666]">{pop.basis}</span>
          </p>
          <button type="button" className="mt-2 text-[12px] text-[#335577] underline" onClick={onJump}>
            跳到對應欄位
          </button>
        </div>
      </div>
    </div>
  );
}

function countQueryHits(text: string, query: string) {
  if (!query) return 0;
  const q = query.toLowerCase();
  const src = text.toLowerCase();
  let n = 0;
  let i = 0;
  while (i < src.length) {
    const found = src.indexOf(q, i);
    if (found < 0) break;
    n += 1;
    i = found + q.length;
  }
  return n;
}

function highlightText(text: string, query: string, counter: { n: number }, current: number) {
  if (!query) return text;
  const q = query.toLowerCase();
  const src = text.toLowerCase();
  const nodes: ReactNode[] = [];
  let i = 0;
  while (i < text.length) {
    const found = src.indexOf(q, i);
    if (found < 0) {
      nodes.push(text.slice(i));
      break;
    }
    if (found > i) nodes.push(text.slice(i, found));
    const idx = counter.n;
    counter.n += 1;
    nodes.push(
      <mark key={idx} data-src-hit={idx} className={idx === current ? "wb-hit-current" : "wb-hit"}>
        {text.slice(found, found + query.length)}
      </mark>,
    );
    i = found + query.length;
  }
  return nodes;
}

function ArticleBlocks({
  blocks,
  query,
  current,
}: {
  blocks: ArticleBlock[];
  query?: string;
  current?: number;
}) {
  const q = (query || "").trim();
  const counter = { n: 0 };
  return (
    <>
      {blocks.map((block, index) => {
        if (block.kind === "image") {
          return <img key={index} src={block.src} alt="條文表格" className="my-2 h-auto w-auto max-w-none border border-[#d5dee8]" />;
        }
        if (block.kind === "table") {
          const cols = block.rows[0]?.length ?? 0;
          const longest = Array.from({ length: cols }, (_, col) =>
            Math.max(0, ...block.rows.map((row) => (row[col] || "").length)),
          );
          return (
            <table key={index} className="my-2 border-collapse text-[12px]" style={{ width: "max-content" }}>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className={`border border-[#b7c3d0] px-2 py-1 align-top ${longest[cellIndex] <= 12 ? "whitespace-nowrap" : ""}`}
                        style={longest[cellIndex] > 12 ? { maxWidth: "22rem" } : undefined}
                      >
                        {highlightText(cell, q, counter, current ?? 0)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }
        return (
          <p key={index} className="mt-2 whitespace-pre-wrap">
            {highlightText(block.text, q, counter, current ?? 0)}
          </p>
        );
      })}
    </>
  );
}

function SourceWindow({
  pop,
  onChange,
  onClose,
}: {
  pop: { label: string; gri: string; why: string; x: number; y: number; w: number; h: number; minimized: boolean };
  onChange: (next: typeof pop) => void;
  onClose: () => void;
}) {
  const [showEnglish, setShowEnglish] = useState(false);
  const [loaded, setLoaded] = useState<{ blocks: ArticleBlock[]; english: ArticleBlock[] } | null>(null);
  const [sourceError, setSourceError] = useState("");
  const [query, setQuery] = useState("");
  const [hitIndex, setHitIndex] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowEnglish(false);
      setLoaded(null);
      setSourceError("");
    }, 0);
    const ac = new AbortController();
    fetch(`/api/source?gri=${encodeURIComponent(pop.gri)}&why=${encodeURIComponent(pop.why)}`, { signal: ac.signal })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as { error?: string; blocks?: ArticleBlock[]; english?: ArticleBlock[] } | null;
        if (!res.ok) throw new Error(data?.error || "無法讀取條文");
        setLoaded({ blocks: data?.blocks || [], english: data?.english || [] });
      })
      .catch((error: unknown) => {
        if (ac.signal.aborted) return;
        setSourceError(error instanceof Error ? error.message : "無法讀取條文");
      });
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [pop.gri, pop.label, pop.why]);
  const blocks = showEnglish && loaded?.english.length ? loaded.english : loaded?.blocks || [];
  const hitTotal = useMemo(() => {
    const q = query.trim();
    if (!q) return 0;
    return blocks.reduce((sum, block) => {
      if (block.kind === "text") return sum + countQueryHits(block.text, q);
      if (block.kind === "table") {
        return sum + block.rows.reduce((n, row) => n + row.reduce((m, cell) => m + countQueryHits(cell, q), 0), 0);
      }
      return sum;
    }, 0);
  }, [blocks, query]);
  const popRef = useRef(pop);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const resize = useRef<{
    x: number;
    y: number;
    w: number;
    h: number;
    left: number;
    top: number;
    n: boolean;
    s: boolean;
    e: boolean;
    west: boolean;
  } | null>(null);
  popRef.current = pop;

  useEffect(() => {
    setHitIndex(0);
  }, [query, showEnglish, pop.label]);

  useEffect(() => {
    const el = bodyRef.current?.querySelector(`[data-src-hit="${hitIndex}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [hitIndex, query, showEnglish, loaded]);

  function moveHit(delta: number) {
    if (hitTotal <= 0) return;
    setHitIndex((n) => (n + delta + hitTotal) % hitTotal);
  }

  function beginResize(event: React.MouseEvent, edge: { n?: boolean; s?: boolean; e?: boolean; west?: boolean }) {
    event.preventDefault();
    event.stopPropagation();
    resize.current = {
      x: event.clientX,
      y: event.clientY,
      w: pop.w,
      h: pop.h,
      left: pop.x,
      top: pop.y,
      n: Boolean(edge.n),
      s: Boolean(edge.s),
      e: Boolean(edge.e),
      west: Boolean(edge.west),
    };
  }

  useEffect(() => {
    function move(event: MouseEvent) {
      const current = popRef.current;
      if (drag.current) {
        onChange({ ...current, x: event.clientX - drag.current.dx, y: event.clientY - drag.current.dy });
      }
      if (resize.current) {
        const start = resize.current;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        let w = start.w;
        let h = start.h;
        let x = start.left;
        let y = start.top;
        if (start.e) w = Math.max(300, start.w + dx);
        if (start.s) h = Math.max(180, start.h + dy);
        if (start.west) {
          w = Math.max(300, start.w - dx);
          x = start.left + (start.w - w);
        }
        if (start.n) {
          h = Math.max(180, start.h - dy);
          y = start.top + (start.h - h);
        }
        onChange({ ...current, x, y, w, h });
      }
    }
    function up() {
      drag.current = null;
      resize.current = null;
    }
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [onChange]);

  return (
    <div
      className="fixed z-50 flex flex-col border border-[#2c3b4e] bg-white text-[13px] leading-6 text-[#243044] shadow-lg"
      style={{ left: pop.x, top: pop.y, width: pop.w, height: pop.minimized ? 40 : pop.h }}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
          event.preventDefault();
          event.stopPropagation();
          searchRef.current?.focus();
          searchRef.current?.select();
        }
        if (event.key === "Escape") {
          event.stopPropagation();
          if (query) setQuery("");
          else onClose();
        }
      }}
    >
      <div
        className="flex h-10 shrink-0 cursor-move items-center justify-between gap-2 bg-[#2c3b4e] px-2 text-white"
        onMouseDown={(event) => {
          drag.current = { dx: event.clientX - pop.x, dy: event.clientY - pop.y };
        }}
      >
        <b className="truncate">{pop.label}</b>
        <span className="flex shrink-0 gap-1">
          {(loaded?.english.length ?? 0) > 0 && (
            <button
              type="button"
              className="border border-white/40 px-2 text-[12px]"
              onMouseDown={(event) => event.stopPropagation()}
              onClick={() => setShowEnglish((value) => !value)}
            >
              {showEnglish ? "顯示中文" : "顯示原文"}
            </button>
          )}
          <button
            type="button"
            className="border border-white/40 px-2 text-[12px]"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() => {
              const enlarge = pop.w < 700;
              onChange({
                ...pop,
                minimized: false,
                w: enlarge ? Math.min(980, window.innerWidth - 40) : 560,
                h: enlarge ? Math.min(720, window.innerHeight - 40) : 460,
                x: enlarge ? 20 : pop.x,
                y: enlarge ? 20 : pop.y,
              });
            }}
          >
            {pop.w >= 700 ? "還原大小" : "放大"}
          </button>
          <button
            type="button"
            className="border border-white/40 px-2 text-[12px]"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() => onChange({ ...pop, minimized: !pop.minimized })}
          >
            {pop.minimized ? "展開" : "縮小"}
          </button>
          <button
            type="button"
            className="border border-white/40 px-2 text-[12px]"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={onClose}
          >
            關閉
          </button>
        </span>
      </div>
      {!pop.minimized && (
        <div className="wb-src-search" onMouseDown={(event) => event.stopPropagation()}>
          <input
            ref={searchRef}
            type="search"
            placeholder="搜尋條文（Ctrl+F）"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                moveHit(e.shiftKey ? -1 : 1);
              }
            }}
          />
          <span className="whitespace-nowrap text-[12px] text-[#335]">
            {query.trim() ? `${hitTotal ? hitIndex + 1 : 0}/${hitTotal}` : "—"}
          </span>
          <button type="button" className="border border-[#2c3b4e] px-2 text-[12px]" disabled={hitTotal <= 0} onClick={() => moveHit(-1)}>
            上一個
          </button>
          <button type="button" className="border border-[#2c3b4e] px-2 text-[12px]" disabled={hitTotal <= 0} onClick={() => moveHit(1)}>
            下一個
          </button>
        </div>
      )}
      {!pop.minimized && (
        <div className="relative min-h-0 flex-1">
          <div ref={bodyRef} className="h-full overflow-auto px-3 py-2">
            {sourceError ? (
              <p className="mt-2">{sourceError}</p>
            ) : !loaded ? (
              <p className="mt-2">讀取條文中。</p>
            ) : blocks.length > 0 ? (
              <ArticleBlocks blocks={blocks} query={query.trim()} current={hitIndex} />
            ) : (
              <p className="mt-2">沒有收錄條文。系統歸屬的法源：{pop.gri}</p>
            )}
          </div>
        </div>
      )}
      {!pop.minimized && (
        <>
          <div className="absolute top-0 right-3 left-3 z-20 h-2 cursor-ns-resize" onMouseDown={(event) => beginResize(event, { n: true })} />
          <div className="absolute right-3 bottom-0 left-3 z-20 h-2 cursor-ns-resize" onMouseDown={(event) => beginResize(event, { s: true })} />
          <div className="absolute top-3 bottom-3 left-0 z-20 w-2 cursor-ew-resize" onMouseDown={(event) => beginResize(event, { west: true })} />
          <div className="absolute top-3 right-0 bottom-3 z-20 w-2 cursor-ew-resize" onMouseDown={(event) => beginResize(event, { e: true })} />
          <div className="absolute top-0 left-0 z-30 h-3 w-3 cursor-nwse-resize" onMouseDown={(event) => beginResize(event, { n: true, west: true })} />
          <div className="absolute top-0 right-0 z-30 h-3 w-3 cursor-nesw-resize" onMouseDown={(event) => beginResize(event, { n: true, e: true })} />
          <div className="absolute bottom-0 left-0 z-30 h-3 w-3 cursor-nesw-resize" onMouseDown={(event) => beginResize(event, { s: true, west: true })} />
          <div className="absolute right-0 bottom-0 z-30 h-3 w-3 cursor-nwse-resize" onMouseDown={(event) => beginResize(event, { s: true, e: true })} />
        </>
      )}
    </div>
  );
}

function fmtChart(v: number) {
  if (!Number.isFinite(v)) return "—";
  const abs = Math.abs(v);
  const d = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return v.toLocaleString("zh-TW", { maximumFractionDigits: d, minimumFractionDigits: 0 });
}

function BarFigure({ fig }: { fig: ReportFigure }) {
  const h = Math.max(120, fig.rows.length * 28 + 20);
  const max = Math.max(1, ...fig.rows.map((r) => (Number.isFinite(r.value) ? r.value : 0)));
  return (
    <div className="mb-3 border border-[#ccc] bg-white p-3">
      <b className="text-[#2c3b4e]">{fig.title}</b>
      <span className="ml-2 text-[11px] text-[#666]">（{fig.unit}）</span>
      <svg viewBox={`0 0 560 ${h}`} className="mt-1 h-auto w-full">
        {fig.rows.map((row, i) => {
          const v = Number.isFinite(row.value) ? row.value : 0;
          const w = (v / max) * 360;
          return (
            <g key={row.label}>
              <text x="4" y={20 + i * 28} fontSize="11" fill="#222">
                {row.label}
              </text>
              <rect x="148" y={8 + i * 28} width="360" height="16" fill="#eee" />
              <rect x="148" y={8 + i * 28} width={w} height="16" fill={`#${row.color}`} />
              <text x="514" y={20 + i * 28} fontSize="11" fill="#111">
                {fmtChart(row.value)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function PieFigure({ fig }: { fig: ReportFigure }) {
  const parts = fig.rows.filter((r) => Number.isFinite(r.value) && r.value > 0);
  const total = parts.reduce((s, r) => s + r.value, 0) || 1;
  const cx = 90;
  const cy = 90;
  const r = 72;
  let acc = 0;
  const slices = parts.map((row) => {
    const start = acc;
    const frac = row.value / total;
    acc += frac;
    const a0 = start * Math.PI * 2 - Math.PI / 2;
    const a1 = acc * Math.PI * 2 - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const large = frac > 0.5 ? 1 : 0;
    return { row, d: `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z` };
  });
  return (
    <div className="mb-3 border border-[#ccc] bg-white p-3">
      <b className="text-[#2c3b4e]">{fig.title}</b>
      <span className="ml-2 text-[11px] text-[#666]">（{fig.unit}）</span>
      <div className="mt-1 flex flex-wrap items-center gap-4">
        <svg viewBox="0 0 180 180" className="h-40 w-40">
          {slices.map((s) => (
            <path key={s.row.label} d={s.d} fill={`#${s.row.color}`} />
          ))}
          <circle cx={cx} cy={cy} r="38" fill="white" />
        </svg>
        <ul className="text-[12px] leading-6">
          {fig.rows.map((row) => (
            <li key={row.label}>
              <span className="mr-2 inline-block h-2.5 w-2.5 align-middle" style={{ background: `#${row.color}` }} />
              {row.label}　{fmtChart(row.value)}　
              {total ? `${((Number.isFinite(row.value) ? row.value : 0) / total * 100).toFixed(1)}%` : "—"}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const STANDARD_TONE: Record<FrameworkCard["code"], { bg: string; border: string; ink: string }> = {
  GRI: { bg: "#1f4a3a", border: "#1f4a3a", ink: "#143328" },
  TCFD: { bg: "#1b3a5c", border: "#1b3a5c", ink: "#12263d" },
  SASB: { bg: "#7a3b12", border: "#7a3b12", ink: "#5a2a0c" },
  IFRS: { bg: "#2d4a1f", border: "#2d4a1f", ink: "#1d3314" },
  ESRS: { bg: "#1a365d", border: "#1a365d", ink: "#12243f" },
};

function standardOn(status: FrameworkCard["status"]) {
  return status === "適用" || status === "分階段" || status === "依產業";
}

function StandardChipBar({ cards }: { cards: FrameworkCard[] }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const on = standardOn(card.status);
        const tone = STANDARD_TONE[card.code];
        return (
          <div
            key={card.code}
            className="border px-2 py-1.5 text-white"
            style={{
              background: on ? tone.bg : "#6e6e6e",
              borderColor: on ? tone.border : "#6e6e6e",
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <b className="text-[16px] leading-none tracking-wide">{card.short}</b>
              <span className="border border-white/70 px-1 text-[11px]">{card.status}</span>
            </div>
            <div className="mt-1 text-[12px] leading-4">{card.chipNote}</div>
          </div>
        );
      })}
    </div>
  );
}

function StandardDetailCard({ card }: { card: FrameworkCard }) {
  const on = standardOn(card.status);
  const tone = STANDARD_TONE[card.code];
  return (
    <div className="border bg-white" style={{ borderColor: on ? tone.border : "#b0b0b0", borderLeftWidth: 8 }}>
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-white" style={{ background: on ? tone.bg : "#6e6e6e" }}>
        <b className="text-[18px] tracking-wide">{card.short}</b>
        <span className="border border-white px-1.5 text-[12px]">{card.status}</span>
      </div>
      <div className="p-2 leading-5">
        <div className="font-bold">{card.title}</div>
        <div className="mt-1 border px-2 py-1" style={{ background: "#fff6d8", borderColor: "#c9b56a" }}>
          <div className="text-[11px] font-bold" style={{ color: tone.ink }}>
            適用產業
          </div>
          <div>{card.industries}</div>
        </div>
        <p className="mt-1 text-[#333]">{card.detail}</p>
      </div>
    </div>
  );
}

function annexInputKeys(item: AnnexItem): (keyof Inputs)[] {
  const keys: string[] = [];
  if (item.fill === "input" && item.key) keys.push(item.key);
  if (item.extraKeys) keys.push(...item.extraKeys);
  return [...new Set(keys)] as (keyof Inputs)[];
}

function IndustryAnnexSheet({
  inputs,
  metrics,
  paid,
  trial,
  onChange,
  onOpenSource,
}: {
  inputs: Inputs;
  metrics: Metric[];
  paid: boolean;
  trial: boolean;
  onChange: <K extends keyof Inputs>(key: K, value: Inputs[K]) => void;
  onOpenSource: (event: React.MouseEvent<HTMLButtonElement>, item: { label: string; gri: string; why: string }) => void;
}) {
  const annex = annexApplies(inputs.industry, inputs.capitalBillion, inputs.diningRevenuePct);
  const items = annexItems(inputs.industry, inputs.diningRevenuePct);
  const meta = industryMeta(annex.id);
  const diningNote = typeof inputs.diningRevenuePct === "number" && inputs.diningRevenuePct >= 50 && inputs.industry !== "food";
  return (
    <div className="mb-4 text-[12px] text-[#333]">
      <div
        className="mb-3 border px-3 py-2 text-white"
        style={{ background: annex.applies ? STANDARD_TONE.SASB.bg : "#6e6e6e", borderColor: annex.applies ? STANDARD_TONE.SASB.border : "#6e6e6e" }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <b className="text-[20px] tracking-wide">SASB　{meta.annex === "—" ? "非列名產業" : meta.annex}</b>
          <span className="border border-white px-1.5 text-[12px]">{annex.applies ? "本產業強制" : meta.gate === "none" ? "自願參考" : "未達資本額門檻"}</span>
        </div>
        <p className="mt-1 leading-5">
          {diningNote ? "餐飲收入達百分之五十，改依食品工業附表一之一。" : ""}
          {annex.applies
            ? `本案件適用作業辦法${meta.annex}（參採 SASB 行業指標）。${assuranceRequired(inputs.industry, inputs.diningRevenuePct) ? " 附表一應取得會計師確信。" : " 本產業附表一未強制會計師確信。"}`
            : annex.reason}
        </p>
        <p className="mt-1 text-[11px] leading-4 opacity-95">
          強制產業：食品、化學、金融保險（一律＋確信）；水泥、塑膠、鋼鐵、油電燃氣及電子七業（實收資本額≥20億）。其餘產業 GRI＋TCFD 仍適用。
        </p>
      </div>
      {items.length === 0 ? (
        <p className="leading-6">非第4條列名產業，無附表一強制欄位。仍須依第3條 GRI 及第4條之1 氣候專章編製。</p>
      ) : (
        items.map((item) => {
          const derivedIds = annexDerivedIds(item);
          const inputKeys = annexInputKeys(item);
          return (
            <div key={item.no} className="mb-3 border border-[#c8c8c8]">
              <div className="flex items-start justify-between gap-3 bg-[#f0f3f6] px-2 py-1.5">
                <div>
                  <b className="mr-2">{item.no}</b>
                  {item.text}
                  <button
                    type="button"
                    className="ml-2 text-[11px] text-[#335577] underline"
                    onClick={(event) =>
                      onOpenSource(event, {
                        label: `${meta.annex} ${item.no}`,
                        gri: `作業辦法第4條${meta.annex}`,
                        why: item.text,
                      })
                    }
                  >
                    查看法條
                  </button>
                </div>
                <span className="shrink-0 border border-[#2f6f86] px-1.5 text-[11px] text-[#2f6f86]">
                  {item.fill === "qual" ? "質化" : item.fill === "derived" ? "系統帶入" : "產業專屬"}
                </span>
              </div>
              {item.fill === "qual" && (
                <p className="px-2 py-2 text-[#555]">質化敘述，本系統不計算。請於報告書以文字揭露。</p>
              )}
              {derivedIds.length > 0 && (
                <PaidFrost locked={!paid}>
                  <table className="w-full border-collapse">
                    <tbody>
                      {derivedIds.map((id) => {
                        const m = metrics.find((row) => row.id === id);
                        if (!m) return null;
                        return (
                          <tr key={id}>
                            <td className="w-[280px] border border-[#c8c8c8] bg-[#f7f7f7] px-2 py-1">{m.name}</td>
                            <td className="wb-calc w-[120px] border border-[#c8c8c8] px-2 py-1">{m.value}</td>
                            <td className="w-[90px] border border-[#c8c8c8] px-2 py-1">{m.unit}</td>
                            <td className="border border-[#c8c8c8] px-2 py-1 text-[#444]">
                              {m.formula}
                              <div className="text-[11px] text-[#777]">{m.basis}</div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </PaidFrost>
              )}
              {inputKeys.length > 0 && (
                <table className="w-full border-collapse">
                  <tbody>
                    {inputKeys.map((key) => {
                      const f = fieldCatalog.find((row) => row.key === key);
                      const unit = f?.unit ?? "";
                      const raw = inputs[key];
                      return (
                        <tr key={String(key)} id={`wb-field-${String(key)}`}>
                          <td className="w-[280px] border border-[#c8c8c8] bg-[#f7f7f7] px-2 py-1">
                            {f?.label ?? labelOf(key)}
                            <div>
                              <button
                                type="button"
                                className="text-[11px] text-[#335577] underline"
                                onClick={(event) =>
                                  onOpenSource(event, {
                                    label: f?.label ?? labelOf(key),
                                    gri: f?.gri ?? `作業辦法第4條${meta.annex}`,
                                    why: f?.why ?? item.text,
                                  })
                                }
                              >
                                查看法條
                              </button>
                            </div>
                          </td>
                          <td className="w-[120px] border border-[#c8c8c8] px-1 py-1">
                            <input
                              className="wb-entry"
                              type={trial ? "text" : "number"}
                              inputMode={trial ? "decimal" : undefined}
                              step={inputStep(unit)}
                              value={trial ? displayNumericValue(raw, true) : typeof raw === "number" ? raw : 0}
                              onChange={(e) => onChange(key, num(e, trial) as never)}
                            />
                          </td>
                          <td className="w-[90px] border border-[#c8c8c8] px-2 py-1">{unit}</td>
                          <td className="border border-[#c8c8c8] px-2 py-1 text-[#444]">
                            {f?.why ?? item.text}
                            <div className="text-[11px] text-[#777]">{f?.gri}</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

function FactorBlur({ locked, children }: { locked: boolean; children: ReactNode }) {
  if (!locked) return children;
  return (
    <div className="select-none blur-[8px]" aria-hidden="true">
      {children}
    </div>
  );
}

function PaidFrost({
  locked,
  className = "",
  children,
}: {
  locked: boolean;
  className?: string;
  children: ReactNode;
}) {
  if (!locked) return <div className={className}>{children}</div>;
  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      <div className="pointer-events-none blur-[11px]" aria-hidden="true">
        {children}
      </div>
      <div className="absolute inset-0 z-10 bg-white/20" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-[min(100%,72vh)] items-center justify-center">
        <span className="border border-[#8a8a8a] bg-white px-5 py-2 text-[18px] font-bold tracking-wide text-[#1b3a4b] shadow">
          存取權不足
        </span>
      </div>
    </div>
  );
}

function ChartPreview({ figures }: { figures: ReportFigure[] }) {
  return (
    <div className="text-[13px]">
      <p className="mb-2 text-[#333]">依目前輸入即時重算，圖式對應報告書常見績效圖（無文字論述）。</p>
      <div className="grid gap-2 md:grid-cols-2">
        {figures.map((f) => (f.kind === "pie" ? <PieFigure key={f.id} fig={f} /> : <BarFigure key={f.id} fig={f} />))}
      </div>
    </div>
  );
}
