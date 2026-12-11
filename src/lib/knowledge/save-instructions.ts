import type { MeetDeployAccess } from "../recall/deploy-meet";
import {
  applyInstructionEdit,
  describeKnowledgeUnitInstructions,
  setKnowledgeUnitInstructionOverride,
} from "./instructions";

export async function handleSaveInstructions(request: Request, access: MeetDeployAccess): Promise<Response> {
  if (access !== "allowed") {
    const forbidden = access === "forbidden";
    return Response.json(
      {
        error: forbidden ? "forbidden" : "unauthorized",
        message: forbidden
          ? "A reviewer or admin can edit extraction instructions."
          : "Sign in to edit extraction instructions.",
      },
      { status: forbidden ? 403 : 401 },
    );
  }
  let draft = "";
  try {
    draft = await readDraft(request);
  } catch {
    return Response.json({ error: "invalid_request", message: "Send the instructions as text." }, { status: 400 });
  }
  const applied = applyInstructionEdit(draft);
  if (!applied.ok) {
    return Response.json(
      { error: "too_long", message: "Instructions are limited to 20000 characters. The transcript is not stored here." },
      { status: 400 },
    );
  }
  setKnowledgeUnitInstructionOverride(applied.stored);
  const described = describeKnowledgeUnitInstructions();
  return Response.json({
    ok: true,
    source: described.source,
    instructions: described.instructions,
    appendixPending: described.appendixPending,
    message: applied.stored
      ? "Session instructions saved for this server process. The canonical spec file is unchanged."
      : "Session edit cleared. The canonical Flux Knowledge Custodian spec is active.",
  });
}

async function readDraft(request: Request): Promise<string> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const payload = (await request.json()) as unknown;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("invalid");
    const value = (payload as { instructions?: unknown }).instructions;
    if (typeof value !== "string") throw new Error("invalid");
    return value;
  }
  const form = await request.formData();
  const value = form.get("instructions");
  if (typeof value !== "string") throw new Error("invalid");
  return value;
}
