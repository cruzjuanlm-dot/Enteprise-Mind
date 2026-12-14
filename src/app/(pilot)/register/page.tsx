import Link from "next/link";
import {
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Table,
  TableBody,
  TableHead,
  TableRow,
} from "@/components/v2";
import { entityNames, listUnits } from "@/lib/catalog";
import { loadSeedEntities } from "@/lib/ontology";
import { buildRegisterRows } from "@/lib/v2/register-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Register · Flux",
  description: "Working view of systems of record touched by knowledge units.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  if (params.error === "1") {
    return (
      <main>
        <PageHeader
          title="Register"
          description="Systems of record for the Hearthline workspace. Ontology holds official names; Register shows what units touch."
        />
        <ErrorState title="Register could not be loaded" retryHref="/register">
          <p>Retry once the knowledge working tree and ontology seed are available.</p>
        </ErrorState>
      </main>
    );
  }

  try {
    const names = entityNames();
    const systems = loadSeedEntities().filter((entity) => entity.type === "system");
    const units = await listUnits();
    const rows = buildRegisterRows(systems, units, names);

    return (
      <main>
        <PageHeader
          title="Register"
          description="Working view of systems of record — owners, unit counts, and open items. Official names stay on Ontology."
          actions={
            <Link href="/ontology?type=system" className="v2-btn">
              Open Ontology systems
            </Link>
          }
        />
        {rows.length === 0 ? (
          <EmptyState title="No systems in the register">
            <p>
              When ontology systems or units with `systems_touched` are present, they appear here. Until then the register
              stays empty.
            </p>
          </EmptyState>
        ) : (
          <Card>
            <Table>
              <TableHead>
                <tr>
                  <th scope="col">System</th>
                  <th scope="col">Status</th>
                  <th scope="col">Owners</th>
                  <th scope="col">Units</th>
                  <th scope="col">Open items</th>
                </tr>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.systemId}>
                    <td>
                      <Link href={`/ontology?type=system#${encodeURIComponent(row.systemId)}`} className="v2-ink" style={{ fontWeight: 600, textDecoration: "none" }}>
                        {row.name}
                      </Link>
                      <div className="v2-id" style={{ marginTop: 4 }}>
                        {row.systemId}
                      </div>
                      <div className="v2-muted" style={{ fontSize: 12, marginTop: 4, maxWidth: "42ch" }}>
                        {row.summary}
                      </div>
                    </td>
                    <td>{row.status}</td>
                    <td>{row.owners.length ? row.owners.join(", ") : <span className="v2-muted">—</span>}</td>
                    <td className="v2-id">{row.unitCount}</td>
                    <td>
                      {row.openCount === 0 ? (
                        <span className="v2-muted">0</span>
                      ) : (
                        <Link href={`/knowledge-units?status=Proposed`} className="v2-id">
                          {row.openCount}
                        </Link>
                      )}
                    </td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Register" description="Working view of systems of record." />
        <ErrorState title="Register could not be loaded" retryHref="/register">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}
