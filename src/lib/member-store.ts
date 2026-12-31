import { mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { get, put } from "@vercel/blob";
import type { Member } from "@/lib/members";

export type MemberStore = {
  members: Member[];
  credentials: Record<string, string>;
};

const BLOB_PATH = "hanxin-esg/member-store.json";
const membersFile = path.join(process.cwd(), "data", "members.json");
const credentialsFile = path.join(process.cwd(), "data", "member-credentials.json");

const DEMO_PASSWORDS: Record<string, string> = {
  admin: "HxAdmin-2026",
  "firm-free": "TryCalc-2026",
  "firm-paid": "Report-2026",
};

let memory: MemberStore | null = null;
let writeChain: Promise<void> = Promise.resolve();

export function blobStoreConfigured() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.BLOB_STORE_ID && (process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL)),
  );
}

function cloneStore(store: MemberStore): MemberStore {
  return {
    members: store.members.map((member) => ({ ...member })),
    credentials: { ...store.credentials },
  };
}

function readJsonFile<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function seedFromDisk(): MemberStore {
  const envRaw = process.env.MEMBERS_JSON;
  let members: Member[] = [];
  if (envRaw) {
    const parsed = JSON.parse(envRaw) as Member[];
    members = Array.isArray(parsed) ? parsed : [];
  } else {
    const parsed = readJsonFile<Member[]>(membersFile, []);
    members = Array.isArray(parsed) ? parsed : [];
  }
  const fileCredentials = readJsonFile<Record<string, string>>(credentialsFile, {});
  return {
    members,
    credentials: { ...DEMO_PASSWORDS, ...(fileCredentials && typeof fileCredentials === "object" ? fileCredentials : {}) },
  };
}

async function readBlobStore(): Promise<MemberStore | null> {
  try {
    const result = await get(BLOB_PATH, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as Partial<MemberStore>;
    if (!parsed || !Array.isArray(parsed.members)) return null;
    return {
      members: parsed.members,
      credentials: parsed.credentials && typeof parsed.credentials === "object" ? parsed.credentials : {},
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/not found|404|BlobNotFound/i.test(message)) return null;
    throw error;
  }
}

async function writeBlobStore(store: MemberStore) {
  await put(BLOB_PATH, JSON.stringify(store, null, 2), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

function writeDiskStore(store: MemberStore) {
  if (process.env.MEMBERS_JSON) {
    throw new Error("此環境的會員名單由 MEMBERS_JSON 提供，請改環境變數後重新部署。");
  }
  mkdirSync(path.dirname(membersFile), { recursive: true });
  writeFileSync(membersFile, JSON.stringify(store.members, null, 2), "utf8");
  writeFileSync(credentialsFile, JSON.stringify(store.credentials, null, 2), "utf8");
}

export async function hydrateMemberStore() {
  if (blobStoreConfigured()) {
    try {
      const fromBlob = await readBlobStore();
      memory = fromBlob ? cloneStore(fromBlob) : seedFromDisk();
      return memory;
    } catch (error) {
      const message = error instanceof Error ? error.message : "無法讀取會員資料。";
      throw new Error(`無法讀取雲端會員資料：${message}`);
    }
  }
  memory = seedFromDisk();
  return memory;
}

export async function ensureMemberStore() {
  if (!memory) await hydrateMemberStore();
  return memory as MemberStore;
}

export function currentMemberStore(): MemberStore {
  if (!memory) memory = seedFromDisk();
  return memory;
}

export async function persistMemberStore(next: MemberStore) {
  const snapshot = cloneStore(next);
  const run = writeChain.then(async () => {
    if (blobStoreConfigured()) {
      await writeBlobStore(snapshot);
    } else {
      writeDiskStore(snapshot);
    }
    memory = snapshot;
  });
  writeChain = run.catch(() => undefined);
  await run;
}

export async function saveMembersToStore(members: Member[]) {
  const store = await ensureMemberStore();
  await persistMemberStore({ members, credentials: store.credentials });
}

export async function saveMembersAndCredentials(members: Member[], credentials: Record<string, string>) {
  await persistMemberStore({ members, credentials });
}

export async function saveCredentialsToStore(credentials: Record<string, string>) {
  const store = await ensureMemberStore();
  await persistMemberStore({ members: store.members, credentials });
}
