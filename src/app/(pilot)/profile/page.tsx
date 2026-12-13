import { EmptyState, PageHeader } from "@/components/v2";

export const metadata = { title: "Profile · Flux" };

export default function ProfilePage() {
  return (
    <main>
      <PageHeader title="Profile" description="Account details for this Hearthline demo session." />
      <EmptyState title="Profile placeholder">
        <p>Use the avatar menu for Tokens, Admin, Workspace mode, and Sign out. Profile fields come later.</p>
      </EmptyState>
    </main>
  );
}
