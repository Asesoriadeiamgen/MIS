"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createAnnouncement, updateAnnouncement } from "@/app/admin/actions";
import { BUTTON_PRIMARY, INPUT } from "@/lib/ui";
import { NOVEDAD_COLORS } from "@/lib/novedades";
import type { Announcement } from "@/types/database";
import RichTextEditor from "@/components/admin/RichTextEditor";

export default function AnnouncementForm(props: { announcement?: Announcement }) {
  const router = useRouter();
  const editing = !!props.announcement;
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Cambia después de guardar una novedad nueva para remontar los editores y vaciarlos
  // (el formulario.reset() no alcanza: el contenido de los editores lo maneja el DOM).
  const [formKey, setFormKey] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    setSaving(true);
    setError(null);
    try {
      if (editing && props.announcement) {
        const result = await updateAnnouncement(props.announcement.id, formData);
        if (result?.error) {
          setError(result.error);
          return;
        }
        router.push("/admin/novedades");
        return;
      }
      const result = await createAnnouncement(formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      formRef.current.reset();
      setFormKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      key={formKey}
      ref={formRef}
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <div>
        <p className="mb-1 text-xs text-gray-500">Etiqueta (ej: Promo, Nuevo, Curso)</p>
        <RichTextEditor name="tag" defaultValue={props.announcement?.tag ?? ""} compact />
      </div>
      <div>
        <p className="mb-1 text-xs text-gray-500">Color de la tarjeta</p>
        <select name="color" defaultValue={props.announcement?.color ?? NOVEDAD_COLORS[0].value} className={INPUT}>
          {NOVEDAD_COLORS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <p className="mb-1 text-xs text-gray-500">Título</p>
        <RichTextEditor name="title" defaultValue={props.announcement?.title ?? ""} compact />
      </div>
      <input
        name="href"
        placeholder="Link opcional (ej: /servicios, /agenda o https://...)"
        defaultValue={props.announcement?.href ?? ""}
        className={`sm:col-span-2 ${INPUT}`}
      />
      {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
      <button type="submit" disabled={saving} className={`sm:col-span-2 ${BUTTON_PRIMARY}`}>
        {saving ? "Guardando..." : editing ? "Guardar cambios" : "Agregar novedad"}
      </button>
    </form>
  );
}
