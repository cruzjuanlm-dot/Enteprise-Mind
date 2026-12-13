import { CatalogBoard, type CatalogRow } from "@/components/catalog-board";
import { entityNames, listComps, listUnits, readUnit } from "@/lib/catalog";
import { TYPE_LABEL } from "@/lib/frontmatter";
import { SAMPLE_ITEMS } from "@/lib/hearthline-fixtures";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Knowledge units · Flux",
  description: "Governed Hearthline knowledge units, one file per unit.",
};

export default async function CatalogPage() {
  const names = entityNames();
  const units = await listUnits();
  const governed: CatalogRow[] = await Promise.all(units.map(async (unit) => {
    const body = (await readUnit(unit)).body.split("\n").find((line) => line.trim() && !line.startsWith("#")) ?? unit.title;
    return {
      id: unit.id,
      title: unit.title,
      type: unit.type,
      status: unit.status,
      project: names.get(unit.project) ?? unit.project,
      owner: names.get(unit.owner) ?? unit.owner,
      path: unit.path,
      source: unit.sourceId,
      statement: body.trim(),
      sample: false,
      href: `/knowledge-units/${unit.id}`,
    };
  }));
  const sample: CatalogRow[] = SAMPLE_ITEMS.map((item) => ({
    id: item.id,
    title: item.title,
    type: item.type,
    status: item.status,
    project: item.project,
    owner: item.department,
    path: "Hearthline sample · not a governed file",
    source: item.sourceId.slice(0, 19),
    statement: item.statement,
    sample: true,
    href: null,
  }));
  const comps = await listComps();

  return (
    <main>
      <header className="page-heading">
        <div>
          <h2>Knowledge units</h2>
          <p>
            Governed files stay under the project that wrote them. The Hearthline sample sits in the same grid and is labeled Sample. Company scope is a tag. The file does not move.
          </p>
        </div>
      </header>
      <CatalogBoard rows={[...governed, ...sample]} />
      {comps.length > 0 ? (
        <section className="panel follow" aria-labelledby="comp-heading">
          <div className="panel-heading">
            <div>
              <h2 id="comp-heading">Compositions</h2>
              <p>A composition points at units that belong in one reading.</p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {comps.map((comp) => (
                  <tr key={comp.id}>
                    <td className="mono">{comp.id}</td>
                    <td>{comp.title}</td>
                    <td>{comp.status}</td>
                    <td>{comp.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      <p className="meta follow">Type guide: {Object.values(TYPE_LABEL).join(" · ")}</p>
    </main>
  );
}
