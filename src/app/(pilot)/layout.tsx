import { Suspense } from "react";
import { LoadingRecords } from "@/components/loading-records";
import { PendingNavigation } from "@/components/pending-navigation";
import { V2ShellLayout } from "@/components/v2/shell-layout";

export const dynamic = "force-dynamic";

export default async function PilotLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <V2ShellLayout>
      <Suspense fallback={<LoadingRecords />}>
        <PendingNavigation>{children}</PendingNavigation>
      </Suspense>
    </V2ShellLayout>
  );
}
