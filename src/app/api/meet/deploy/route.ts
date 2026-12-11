import { handleDeployGoogleMeet, handleMeetBotStatus, meetDeployAccess } from "@/lib/recall/deploy-meet";
import { liveRecallDeps } from "@/lib/recall/runtime";
import { getContext } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { actor } = await getContext();
  return handleDeployGoogleMeet(request, liveRecallDeps(), meetDeployAccess(actor));
}

export async function GET(request: Request) {
  const { actor } = await getContext();
  return handleMeetBotStatus(request, liveRecallDeps(), meetDeployAccess(actor));
}
