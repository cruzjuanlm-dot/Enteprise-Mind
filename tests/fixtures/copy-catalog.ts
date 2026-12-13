import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const appRoot = path.resolve(import.meta.dirname, "../..");
const knowledgeRoot = path.join(appRoot, "tests/fixtures/knowledge");

export function copyCatalog(prefix = "flux-catalog-"): string {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.cpSync(path.join(appRoot, "ontology"), path.join(dest, "ontology"), { recursive: true });
  for (const relative of ["projects", "comps", "_control"]) {
    fs.cpSync(path.join(knowledgeRoot, relative), path.join(dest, relative), { recursive: true });
  }
  fs.copyFileSync(path.join(knowledgeRoot, "INDEX.md"), path.join(dest, "INDEX.md"));
  fs.mkdirSync(path.join(dest, "supabase/migrations"), { recursive: true });
  fs.copyFileSync(path.join(appRoot, "supabase/seed_entities.sql"), path.join(dest, "supabase/seed_entities.sql"));
  fs.copyFileSync(
    path.join(appRoot, "supabase/migrations/20261123120000_entities.sql"),
    path.join(dest, "supabase/migrations/20261123120000_entities.sql"),
  );
  return dest;
}
