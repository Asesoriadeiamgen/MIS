import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AnnouncementForm from "@/components/admin/AnnouncementForm";

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

export default async function EditarAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: announcement } = await supabase.from("announcements").select("*").eq("id", id).single();

  if (!announcement) notFound();

  return (
    <div>
      <Link href="/admin/novedades" className="text-xs underline">
        ← Volver a novedades
      </Link>
      <h1 className="mb-4 mt-2 text-xl font-semibold">Editar: {stripHtml(announcement.title)}</h1>
      <AnnouncementForm announcement={announcement} />
    </div>
  );
}
