import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AnnouncementForm from "@/components/admin/AnnouncementForm";
import ToggleActiveButton from "@/components/admin/ToggleActiveButton";
import DeleteButton from "@/components/admin/DeleteButton";
import DraggableList from "@/components/admin/DraggableList";
import { toggleAnnouncementActive, deleteAnnouncement, reorderAnnouncements } from "@/app/admin/actions";
import { novedadColorLabel } from "@/lib/novedades";

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

export default async function AdminNovedadesPage() {
  const supabase = await createClient();
  const { data: items } = await supabase.from("announcements").select("*").order("sort_order", { ascending: true });

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Novedades y promos</h1>
      <p className="mb-4 text-sm text-gray-500">
        Se muestran como tarjetas en la home, debajo de la portada. Arrastrá para reordenarlas.
      </p>
      <AnnouncementForm />

      <DraggableList
        items={(items ?? []).map((item) => ({
          id: item.id,
          content: (
            <>
              <div>
                <p className="text-sm font-medium">
                  {stripHtml(item.tag)} · {stripHtml(item.title)}
                </p>
                <p className="text-xs text-gray-500">
                  {novedadColorLabel(item.color)}
                  {item.href ? ` · ${item.href}` : ""} · {item.is_active ? "Activa" : "Inactiva"}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Link href={`/admin/novedades/${item.id}/editar`} className="text-xs underline">
                  Editar
                </Link>
                <ToggleActiveButton id={item.id} isActive={item.is_active} action={toggleAnnouncementActive} />
                <DeleteButton
                  id={item.id}
                  action={deleteAnnouncement}
                  confirmMessage={`¿Borrar la novedad "${stripHtml(item.title)}" de forma permanente?`}
                />
              </div>
            </>
          ),
        }))}
        reorderAction={reorderAnnouncements}
      />
    </div>
  );
}
