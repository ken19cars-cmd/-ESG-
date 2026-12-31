import { currentMemberStore, saveCredentialsToStore } from "@/lib/member-store";

const DEMO_PASSWORDS: Record<string, string> = {
  admin: "HxAdmin-2026",
  "firm-free": "TryCalc-2026",
  "firm-paid": "Report-2026",
};

export function getIssuedPassword(username: string) {
  return currentMemberStore().credentials[username] || DEMO_PASSWORDS[username] || "";
}

export async function setIssuedPassword(username: string, password: string) {
  const credentials = { ...currentMemberStore().credentials, [username]: password };
  await saveCredentialsToStore(credentials);
}

export async function renameIssuedPassword(from: string, to: string) {
  if (!from || !to || from === to) return;
  const credentials = { ...currentMemberStore().credentials };
  const password = credentials[from] || DEMO_PASSWORDS[from] || "";
  if (password) credentials[to] = password;
  delete credentials[from];
  await saveCredentialsToStore(credentials);
}
