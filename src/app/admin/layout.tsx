import { V2ShellLayout } from "@/components/v2/shell-layout";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <V2ShellLayout scopeOverride="Hearthline Instruments · Admin" noteOverride={null}>
      {children}
    </V2ShellLayout>
  );
}
