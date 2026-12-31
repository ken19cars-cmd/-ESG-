import { currentSession } from "@/lib/auth";
import { findMember, hasPermission } from "@/lib/members";
import { auditOfficialFactors } from "@/lib/official-factors";

export async function GET(req: Request) {
  const session = await currentSession();
  const member = session ? findMember(session.username) : null;
  if (!member || !hasPermission(member, "factorCheck")) {
    return Response.json({ error: "此帳號尚未開通係數連線核對。" }, { status: 402 });
  }
  const url = new URL(req.url);
  const year = url.searchParams.get("year") || "2025";
  const refrigerant = url.searchParams.get("refrigerant") || "R-134a";
  const audit = await auditOfficialFactors(year, refrigerant);
  return Response.json(audit);
}
