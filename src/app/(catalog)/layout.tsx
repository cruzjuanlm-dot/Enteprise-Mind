import { AppFrame } from "@/components/app-frame";
import { listUnits } from "@/lib/catalog";
import { captureQueue } from "@/lib/hearthline-fixtures";

export default async function CatalogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const units = await listUnits();
  return (
    <AppFrame
      showNav
      signedIn={false}
      scope="Hearthline Instruments · Demo"
      note="Knowledge catalog"
      counts={{ "/catalog": units.length, "/meetings": captureQueue().length }}
    >
      {children}
    </AppFrame>
  );
}
