import Link from "next/link";
import { StatusChip } from "@/components/status-chip";
import { loadVisibleUnits, searchUnits } from "@/lib/desk/read";
import { deskSnapshot } from "@/lib/desk/store";
import { TYPE_CODES, TYPE_LABEL } from "@/lib/frontmatter";
import { loadSeedEntities } from "@/lib/ontology";

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const type = TYPE_CODES.find((code) => code === params.type) ?? null;
  const names = new Map(loadSeedEntities().map((entity) => [entity.id, entity.name]));
  const loaded = await loadVisibleUnits(deskSnapshot());
  const matches = (query ? searchUnits(loaded.units, query, names) : []).filter(
    (unit) => !type || unit.type === type,
  );

  return (
    <main>
      <header className="page-heading">
        <div>
          <h2>Results</h2>
          <p>Titles, bodies, ids, owners, and entity names. The reader does not search discarded transcripts.</p>
        </div>
      </header>
      <nav className="subtabs" aria-label="Type">
        <Link href={query ? `/search?q=${encodeURIComponent(query)}` : "/search"} className={type ? "" : "active"}>
          All
        </Link>
        {TYPE_CODES.map((code) => (
          <Link
            key={code}
            href={`/search?${new URLSearchParams({ ...(query ? { q: query } : {}), type: code }).toString()}`}
            className={type === code ? "active" : ""}
          >
            {TYPE_LABEL[code]}
          </Link>
        ))}
      </nav>
      <form className="cluster" action="/search" method="get">
        {type ? <input type="hidden" name="type" value={type} /> : null}
        <label className="field filter-field">
          <span className="label flat">Query</span>
          <input name="q" type="search" defaultValue={query} />
        </label>
        <button className="btn" type="submit">
          Search
        </button>
      </form>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Matches</h2>
            <p>
              {query
                ? `${matches.length} ${matches.length === 1 ? "unit" : "units"} for “${query}”.`
                : "Enter a word from a unit. The header search uses this same grid."}
            </p>
          </div>
        </div>
        {query && matches.length === 0 ? (
          <div className="empty-state">
            <p>No units match that query.</p>
            <p>Try a title, an owner, or an id from the catalog.</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="empty-state">
            <p>The results grid is waiting for a query.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Scope</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((unit) => (
                  <tr key={unit.id}>
                    <td className="mono">
                      <Link href={`/units/${unit.id}`}>{unit.id}</Link>
                    </td>
                    <td>{unit.title}</td>
                    <td>{TYPE_LABEL[unit.type]}</td>
                    <td>
                      {unit.scope}
                      {unit.domain ? ` · ${unit.domain}` : ""}
                    </td>
                    <td>
                      <StatusChip status={unit.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
