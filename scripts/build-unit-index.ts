import path from "node:path";
import { validateRepository } from "../src/lib/validate-content";
import { writeUnitIndex } from "../src/lib/unit-index";

const contentRoot = process.argv[2] ? path.resolve(process.argv[2]) : "";
if (!contentRoot) {
  console.error("Usage: npm run build-unit-index -- <path-to-flux-knowledge-base>");
  console.error("Governed units live in the knowledge repository. This command rewrites INDEX.md there and checks it against the schemas in this app.");
  process.exit(1);
}

const units = writeUnitIndex(contentRoot);
const issues = validateRepository(process.cwd(), { contentRoot, requireContent: true });
if (issues.length > 0) {
  for (const issue of issues) console.error(`${issue.file}: ${issue.message}`);
  process.exit(1);
}

console.log(`Wrote INDEX.md and _control/ledgers/unit-index.json in ${contentRoot} (${units.length} units).`);
