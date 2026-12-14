import { redirect } from "next/navigation";

/** Legacy Ingest tab — re-homed into the single Capture page. */
export default async function IngestRedirect({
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
