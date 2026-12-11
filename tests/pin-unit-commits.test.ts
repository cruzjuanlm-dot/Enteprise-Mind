import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");

test("pin-unit-commits runs under the workflow tsx invocation", () => {
  const output = execFileSync(path.join(root, "node_modules/.bin/tsx"), ["scripts/pin-unit-commits.ts"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
    },
  });
  assert.match(output, /Supabase is not configured\. Unit commit pins were not written\./);
});
