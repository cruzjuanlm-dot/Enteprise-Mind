import fs from "node:fs";
import path from "node:path";
import { connectRecallCalendar } from "../src/lib/recall/connect-calendar";
import { RecallError } from "../src/lib/recall/errors";

/**
 * Connect the dedicated Google account to Recall Calendar V2.
 * Prints only the calendar id. Secrets stay in the environment.
 *
 *   npx tsx scripts/connect-recall-calendar.ts
 */
function loadLocalEnv(): void {
  for (const name of [".env.local", ".env"]) {
    const file = path.join(process.cwd(), name);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
      if (process.env[key]) continue;
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
        (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  }
}

async function main(): Promise<void> {
  loadLocalEnv();
  try {
    const calendarId = await connectRecallCalendar({ env: process.env, fetch: globalThis.fetch });
    process.stdout.write(`${calendarId}\n`);
  } catch (error) {
    const code = error instanceof RecallError ? error.code : "connect_failed";
    process.stderr.write(`${code}\n`);
    process.exitCode = 1;
  }
}

void main();
