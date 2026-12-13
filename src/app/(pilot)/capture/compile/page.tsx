import { redirect } from "next/navigation";

/** Legacy Compile tab — re-homed into the single Capture page (Kilnwatch sample / ingest). */
export default async function CompileRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const suffix = query.toString();
  redirect(suffix ? `/capture?${suffix}` : "/capture");
}
