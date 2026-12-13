import fs from "node:fs";
import path from "node:path";
import { createAdapters } from "./adapters/config";
import { asStrings, parseFrontmatter } from "./frontmatter";
import { loadSeedEntities } from "./ontology";
import { collectUnits, type UnitIndexEntry } from "./unit-index";

export type CompEntry = {
  id: string;
  title: string;
  summary: string;
  status: string;
  owner: string;
  units: string[];
  entities: string[];
  body: string;
};

export async function listUnits(): Promise<UnitIndexEntry[]> {
  const root = await createAdapters().repo.workingTree();
  return collectUnits(root);
}

export async function readUnit(entry: UnitIndexEntry): Promise<{ entry: UnitIndexEntry; body: string }> {
  if (entry.path.includes("..") || !entry.path.startsWith("projects/") || !entry.path.endsWith(".md")) {
    throw new Error("Unit path escapes the projects directory.");
  }
  const root = await createAdapters().repo.workingTree();
  const projectsRoot = path.resolve(root, "projects");
  const absolute = path.resolve(root, entry.path);
  if (absolute !== projectsRoot && !absolute.startsWith(`${projectsRoot}${path.sep}`)) {
    throw new Error("Unit path escapes the projects directory.");
  }
  const markdown = fs.readFileSync(absolute, "utf8");
  return { entry, body: parseFrontmatter(markdown).body.trim() };
}

export async function listComps(): Promise<CompEntry[]> {
  const root = await createAdapters().repo.workingTree();
  const directory = path.join(root, "comps");
  if (!fs.existsSync(directory)) return [];
  const comps: CompEntry[] = [];
  for (const id of fs.readdirSync(directory)) {
    const file = path.join(directory, id, "COMP.md");
    if (!fs.existsSync(file)) continue;
    const { data, body } = parseFrontmatter(fs.readFileSync(file, "utf8"));
    comps.push({
      id: String(data.id),
      title: String(data.title),
      summary: String(data.summary ?? ""),
      status: String(data.status),
      owner: String(data.owner),
      units: asStrings(data.units, "units"),
      entities: asStrings(data.entities, "entities"),
      body: body.trim(),
    });
  }
  return comps.sort((left, right) => left.id.localeCompare(right.id));
}

export function entityNames(): Map<string, string> {
  return new Map(loadSeedEntities().map((entity) => [entity.id, entity.name]));
}
