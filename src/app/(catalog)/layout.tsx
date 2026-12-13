import { V2ShellLayout } from "@/components/v2/shell-layout";

export default async function CatalogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <V2ShellLayout noteOverride="Knowledge catalog">{children}</V2ShellLayout>;
}
