import { redirect } from "next/navigation";

export default async function CatalogUnitRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/knowledge-units/${id}`);
}
