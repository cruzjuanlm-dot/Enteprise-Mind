import { SchemaLoadError } from "../src/lib/schema-layers";
import { validateRepository } from "../src/lib/validate-content";

let issues;
try {
  issues = validateRepository(process.cwd());
} catch (error) {
  if (error instanceof SchemaLoadError) {
    console.error(`${error.file}: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
if (issues.length === 0) {
  console.log("Schemas and seed entities are valid. Governed units are checked when a projects directory is present.");
  process.exit(0);
}

for (const issue of issues) console.error(`${issue.file}: ${issue.message}`);
process.exit(1);
