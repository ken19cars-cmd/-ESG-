import {
  defaultInputs,
  isBlankValue,
  startingInputs,
  trialEmptyInputs,
  type Inputs,
} from "@/lib/esg-engine";
import type { IndustryId } from "@/lib/industry-rules";

export function isTrialMember(member: { role?: string; plan?: string }) {
  return member.role !== "admin" && member.plan === "free";
}

export function baseInputsFor(trial: boolean) {
  return startingInputs(trial);
}

export function parseNumericInput(raw: string, trial: boolean) {
  const text = raw.trim();
  if (text === "" || text === "-" || text === "—") return trial ? null : 0;
  const value = Number(text);
  if (!Number.isFinite(value)) return trial ? null : 0;
  return value;
}

export function displayNumericValue(value: unknown, trial: boolean) {
  if (isBlankValue(value)) return trial ? "-" : 0;
  return typeof value === "number" ? value : Number(value);
}

export function displayLockedValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "-";
}

export function withBoundCase(
  base: Inputs,
  bound?: { client: string; industry: IndustryId | ""; capitalBillion: number } | null,
): Inputs {
  if (!bound?.client) return base;
  return {
    ...base,
    client: bound.client,
    industry: bound.industry,
    capitalBillion: bound.capitalBillion,
  };
}

function legacyLooksLikeDefaults(saved: Partial<Inputs>) {
  return (
    saved.revenueMillion === defaultInputs.revenueMillion ||
    saved.electricityKwh === defaultInputs.electricityKwh ||
    saved.headcountEnd === defaultInputs.headcountEnd
  );
}

export function trialInputsFromSaved(saved: Partial<Inputs> & { __trialBlank?: boolean }): Inputs {
  const out: Inputs = { ...trialEmptyInputs };
  const marked = Boolean(saved.__trialBlank);

  if (!isBlankValue(saved.client)) out.client = String(saved.client);
  if (saved.industry) out.industry = saved.industry;
  if (typeof saved.capitalBillion === "number" && Number.isFinite(saved.capitalBillion) && saved.capitalBillion > 0) {
    out.capitalBillion = saved.capitalBillion;
  }

  if (!isBlankValue(saved.year) && (marked || saved.year !== defaultInputs.year || !legacyLooksLikeDefaults(saved))) {
    out.year = String(saved.year);
  }
  if (saved.refrigerantCode && !isBlankValue(saved.refrigerantCode) && (marked || saved.refrigerantCode !== defaultInputs.refrigerantCode)) {
    out.refrigerantCode = saved.refrigerantCode;
  }
  if (typeof saved.moenvRegulated === "boolean") out.moenvRegulated = saved.moenvRegulated;
  if (typeof saved.esrsRequired === "boolean") out.esrsRequired = saved.esrsRequired;
  if (typeof saved.useActivityForGhg === "boolean") out.useActivityForGhg = saved.useActivityForGhg;

  for (const key of Object.keys(defaultInputs) as (keyof Inputs)[]) {
    if (key === "client" || key === "industry" || key === "year" || key === "refrigerantCode" || key === "capitalBillion") continue;
    if (typeof defaultInputs[key] !== "number") continue;
    const raw = saved[key];
    if (raw == null || raw === ("-" as never) || raw === ("—" as never)) continue;
    const value = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(value)) continue;
    if (!marked && value === defaultInputs[key]) continue;
    (out as Record<string, unknown>)[key] = value;
  }

  return out;
}

export function parseSavedInputs(raw: string, trial: boolean): Inputs | null {
  try {
    const parsed = JSON.parse(raw) as Partial<Inputs> & { __trialBlank?: boolean };
    if (!parsed || typeof parsed !== "object") return null;
    if (!trial) {
      const merged = { ...defaultInputs, ...parsed };
      delete (merged as { __trialBlank?: boolean }).__trialBlank;
      return merged;
    }
    return trialInputsFromSaved(parsed);
  } catch {
    return null;
  }
}

export function serializeInputs(value: Inputs, trial: boolean) {
  if (!trial) return JSON.stringify(value);
  return JSON.stringify({ ...value, __trialBlank: true });
}

export function initialInputs(
  trial: boolean,
  bound?: { client: string; industry: IndustryId | ""; capitalBillion: number } | null,
) {
  return withBoundCase(startingInputs(trial), bound);
}
