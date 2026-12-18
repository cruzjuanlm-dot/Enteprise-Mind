import Link from "next/link";
import {
  Button,
  EmptyState,
  ErrorState,
  List,
  ListColumns,
  ListRow,
  PageHeader,
} from "@/components/v2";
import { entityNames, listUnits } from "@/lib/catalog";
import { loadSeedEntities } from "@/lib/ontology";
import { buildRegisterRows, type RegisterRow } from "@/lib/v2/register-view";
import "./register-v4.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Register · Flux",
  description: "Working view of systems of record touched by knowledge units.",
};

const CONNECT_TIP = "Connecting systems is not available yet";

function PlusIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 3v10M3 8h10" strokeLinecap="round" />
    </svg>
  );
}

function ConnectedMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r="6" fill="#2f8a4c" />
      <path
        d="M4.3 7.2l1.8 1.8 3.6-3.8"
        stroke="#fff"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ConnectionCell({ row }: { row: RegisterRow }) {
  if (row.connection === "connected") {
    return (
      <span className="reg-conn-ok">
        <ConnectedMark />
        <span>Connected</span>
      </span>
    );
  }

  return (
    <>
      <span className="reg-conn-miss">Not connected</span>
      <span className="reg-connect-wrap">
        <button type="button" className="v2-btn reg-connect" aria-disabled="true" title={CONNECT_TIP}>
          Connect
        </button>
        <span className="reg-tip" role="tooltip">
          {CONNECT_TIP}
        </span>
      </span>
    </>
  );
}

function RegisterList({ rows }: { rows: RegisterRow[] }) {
  return (
    <List>
      <ListColumns className="reg-colh">
        <span className="reg-c-system">System</span>
        <span className="reg-c-used">Used for</span>
        <span className="reg-c-owner">Owner</span>
        <span className="reg-c-units">Units</span>
        <span className="reg-c-conn">Connection</span>
      </ListColumns>
      {rows.map((row) => {
        const href = `/ontology?type=system#${encodeURIComponent(row.systemId)}`;
        return (
          <ListRow key={row.systemId} className="reg-row">
            <span className="reg-name-wrap">
              <Link href={href} className="reg-name">
                {row.name}
              </Link>
              <span className="reg-row-meta">
                {row.usedFor} · {row.owner} · {row.unitCount}
              </span>
            </span>
            <span className="reg-used">{row.usedFor}</span>
            <span className="reg-owner">{row.owner}</span>
            <span className="reg-units">{row.unitCount}</span>
            <span className="reg-conn">
              <ConnectionCell row={row} />
            </span>
          </ListRow>
        );
      })}
    </List>
  );
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  if (params.error === "1") {
    return (
      <main>
        <PageHeader title="Register" />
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
    const notConnected = rows.filter((row) => row.connection === "not_connected").length;

    return (
      <main>
        <PageHeader
          title="Register"
          tabs={[
            {
              id: "all",
              label: "All systems",
              href: "/register",
              active: true,
              count: rows.length,
            },
            {
              id: "open",
              label: "Not connected",
              href: "/register",
              active: false,
              count: notConnected,
            },
          ]}
          viewBar={<span className="reg-vb-note">Flux reads names and settings, never business data.</span>}
          actions={
            <Button variant="secondary" disabled title={CONNECT_TIP}>
              <PlusIcon />
              Add system
            </Button>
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
          <RegisterList rows={rows} />
        )}
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Register" />
        <ErrorState title="Register could not be loaded" retryHref="/register">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}
