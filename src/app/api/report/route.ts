import { currentSession } from "@/lib/auth";
import { defaultInputs, type Inputs } from "@/lib/esg-engine";
import { findMember, hasPermission } from "@/lib/members";
import { buildReportDocx, reportFileName } from "@/lib/report-docx";
import { defaultReportStyle, styleFromPrompt } from "@/lib/report-style";
import { baseInputsFor, isTrialMember } from "@/lib/trial-inputs";

export async function POST(req: Request) {
  const session = await currentSession();
  const member = session ? findMember(session.username) : null;
  if (!member || !hasPermission(member, "exportWord")) {
    return Response.json({ error: "此帳號尚未開通匯出 Word。" }, { status: 402 });
  }
  const body = (await req.json().catch(() => ({}))) as Partial<Inputs> & { stylePrompt?: string; styleImage?: string };
  const stylePrompt = typeof body.stylePrompt === "string" ? body.stylePrompt.trim() : "";
  const styleImage = typeof body.styleImage === "string" ? body.styleImage : "";
  const { stylePrompt: _prompt, styleImage: _image, ...fields } = body;
  const trial = isTrialMember(member);
  const inputs: Inputs = { ...baseInputsFor(trial), ...fields };
  if (!trial) {
    for (const key of Object.keys(inputs) as (keyof Inputs)[]) {
      const value = inputs[key];
      if (typeof defaultInputs[key] === "number" && (value == null || value === ("-" as never) || !Number.isFinite(Number(value)))) {
        (inputs as Record<string, unknown>)[key] = defaultInputs[key];
      }
    }
  } else {
    for (const key of Object.keys(inputs) as (keyof Inputs)[]) {
      const value = inputs[key];
      if (typeof defaultInputs[key] === "number" && (value == null || value === ("-" as never) || !Number.isFinite(Number(value)))) {
        (inputs as Record<string, unknown>)[key] = null;
      }
    }
  }
  let style = defaultReportStyle;
  if (stylePrompt || styleImage.startsWith("data:image/")) {
    try {
      style = await styleFromPrompt(stylePrompt, styleImage);
    } catch (error) {
      const message = error instanceof Error ? error.message : "美編說明無法套用。";
      return Response.json({ error: message }, { status: 400 });
    }
  }
  const buffer = await buildReportDocx(inputs, style);
  const name = reportFileName(inputs);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}
