import { NextResponse } from "next/server";
import { handleSaveInstructions } from "@/lib/knowledge/save-instructions";
import { meetDeployAccess } from "@/lib/recall/deploy-meet";
import { getContext } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { actor } = await getContext();
  return handleSaveInstructions(request, meetDeployAccess(actor));
}

export function GET() {
  return NextResponse.json({ error: "method_not_allowed" }, { status: 405 });
}
