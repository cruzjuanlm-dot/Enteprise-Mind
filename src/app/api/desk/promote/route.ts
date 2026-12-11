import { promoteDeskUnit } from "@/lib/desk/store";
import { redirectTo, stringField } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const form = await request.formData();
  const id = stringField(form, "unitId") ?? "";
  const domain = stringField(form, "domain") ?? "";
  const outcome = await promoteDeskUnit(id, domain);
  if (!outcome.ok) return redirectTo(request, `/units/${id}?error=${outcome.reason}`);
  const code = outcome.publish.mode === "pull_request" ? "promoted_pr" : "promoted";
  return redirectTo(request, `/units/${id}?result=${code}`);
}
