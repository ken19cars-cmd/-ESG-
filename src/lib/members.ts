import {
  defaultPermissions,
  normalizePermissions,
  planLabel,
  type MemberPermissions,
} from "@/lib/permissions";
import { currentMemberStore, hydrateMemberStore, saveMembersAndCredentials, saveMembersToStore } from "@/lib/member-store";

export type Member = {
  username: string;
  passwordHash: string;
  company: string;
  taxId: string;
  role: "admin" | "member";
  plan: "free" | "paid";
  paidUntil: string;
  displayName?: string;
  companyQuota?: number;
  permissions?: MemberPermissions;
  boundCase?: {
    client: string;
    industry: string;
    capitalBillion: number;
    at: number;
  } | null;
  boundCases?: {
    client: string;
    industry: string;
    capitalBillion: number;
    at: number;
  }[];
};

export function memberQuota(member: Pick<Member, "role" | "companyQuota">) {
  if (member.role === "admin") return 99;
  const n = Number(member.companyQuota);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

export async function ensureMembersReady() {
  await hydrateMemberStore();
}

export function listMembers(): Member[] {
  return currentMemberStore().members;
}

export function findMember(username: string) {
  return listMembers().find((member) => member.username === username) ?? null;
}

export function isPaid(member: Pick<Member, "plan" | "paidUntil">) {
  if (member.plan !== "paid" || !member.paidUntil) return false;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  return member.paidUntil >= today;
}

export function resolvePermissions(member: Pick<Member, "role" | "plan" | "paidUntil" | "permissions">): MemberPermissions {
  if (member.role === "admin") return defaultPermissions("paid", true);
  const fallback = defaultPermissions(member.plan, isPaid(member));
  if (!member.permissions) return fallback;
  return normalizePermissions(member.permissions, fallback);
}

export function hasPermission(
  member: Pick<Member, "role" | "plan" | "paidUntil" | "permissions">,
  key: keyof MemberPermissions,
) {
  return resolvePermissions(member)[key];
}

export async function saveMembers(members: Member[]) {
  await saveMembersToStore(members);
}

export async function saveMembersWithCredentials(members: Member[], credentials: Record<string, string>) {
  await saveMembersAndCredentials(members, credentials);
}

export function listIssuedPasswords() {
  return { ...currentMemberStore().credentials };
}

export function publicMember(member: Member) {
  return {
    username: member.username,
    company: member.company,
    taxId: member.taxId,
    role: member.role,
    plan: member.plan,
    planLabel: planLabel(member.plan, member.role),
    paidUntil: member.paidUntil,
    paid: isPaid(member),
    permissions: resolvePermissions(member),
    displayName: member.displayName || "",
    companyQuota: memberQuota(member),
    boundClient: member.boundCase?.client || member.boundCases?.[0]?.client || "",
  };
}
