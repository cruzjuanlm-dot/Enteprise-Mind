import { AppFrame } from "@/components/app-frame";
import { listUnits } from "@/lib/catalog";
import { captureQueue } from "@/lib/hearthline-fixtures";

export default function CatalogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AppFrame
      showNav
      signedIn={false}
      scope="Hearthline Instruments · Demo"
      note="Knowledge catalog"
      counts={{ "/catalog": listUnits().length, "/meetings": captureQueue().length }}
    >
      {children}
    </AppFrame>
  );
}
