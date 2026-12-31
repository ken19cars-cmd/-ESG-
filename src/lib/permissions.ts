export const PERMISSION_KEYS = [
  "calcResults",
  "exportWord",
  "printReport",
  "factorCheck",
  "viewLaw",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export type MemberPermissions = Record<PermissionKey, boolean>;

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  calcResults: "運算結果與勾稽",
  exportWord: "匯出 Word",
  printReport: "列印報告書",
  factorCheck: "係數連線核對",
  viewLaw: "查看法條",
};

export const TRIAL_PERMISSIONS: MemberPermissions = {
  calcResults: false,
  exportWord: false,
  printReport: false,
  factorCheck: false,
  viewLaw: false,
};

export const OFFICIAL_PERMISSIONS: MemberPermissions = {
  calcResults: true,
  exportWord: true,
  printReport: true,
  factorCheck: true,
  viewLaw: true,
};

export function planLabel(plan: "free" | "paid", role?: "admin" | "member") {
  if (role === "admin") return "管理者";
  return plan === "paid" ? "正式會員" : "試用版會員";
}

export function defaultPermissions(plan: "free" | "paid", officialActive: boolean): MemberPermissions {
  return plan === "paid" && officialActive ? { ...OFFICIAL_PERMISSIONS } : { ...TRIAL_PERMISSIONS };
}

export function normalizePermissions(raw: unknown, fallback: MemberPermissions): MemberPermissions {
  const source = raw && typeof raw === "object" ? (raw as Partial<MemberPermissions>) : {};
  const next = { ...fallback };
  for (const key of PERMISSION_KEYS) {
    if (typeof source[key] === "boolean") next[key] = source[key];
  }
  return next;
}
