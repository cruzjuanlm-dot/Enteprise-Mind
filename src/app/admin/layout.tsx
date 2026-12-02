import { AppFrame } from "@/components/app-frame";
import { listUnits } from "@/lib/catalog";
import { captureQueue } from "@/lib/hearthline-fixtures";

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AppFrame
      showNav
      signedIn={false}
      scope="Hearthline Instruments · Admin"
      note={null}
      counts={{ "/catalog": listUnits().length, "/meetings": captureQueue().length }}
    >
      {children}
    </AppFrame>
  );
}
