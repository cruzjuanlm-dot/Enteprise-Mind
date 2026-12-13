import { AppFrame } from "@/components/app-frame";
import { listUnits } from "@/lib/catalog";
import { captureQueue } from "@/lib/hearthline-fixtures";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const units = await listUnits();
  return (
    <AppFrame
      showNav
      signedIn={false}
      scope="Hearthline Instruments · Admin"
      note={null}
      counts={{ "/catalog": units.length, "/meetings": captureQueue().length }}
    >
      {children}
    </AppFrame>
  );
}
