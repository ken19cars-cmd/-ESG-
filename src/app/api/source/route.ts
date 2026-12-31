import { currentSession } from "@/lib/auth";
import { fieldSource } from "@/lib/field-sources";
import { findMember, hasPermission } from "@/lib/members";

export async function GET(req: Request) {
  const session = await currentSession();
  const member = session ? findMember(session.username) : null;
  if (!member || !hasPermission(member, "viewLaw")) {
    return Response.json({ error: "此帳號尚未開通查看法條。" }, { status: 402 });
  }
  const gri = new URL(req.url).searchParams.get("gri") ?? "";
  const why = new URL(req.url).searchParams.get("why") ?? "";
  const source = fieldSource(gri, why);
  return Response.json({ blocks: source.blocks, english: source.english });
}
