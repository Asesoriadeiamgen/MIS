"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateAccessCode } from "@/lib/codes";
import { sendBookAccessCodeEmail, sendVoucherEmail } from "@/lib/email";

/**
 * Todas las Server Actions de este archivo son solo para el admin. Las que
 * usan createAdminClient() (service role) se saltean RLS por completo, así
 * que sin este chequeo cualquier usuario logueado podría invocarlas
 * directamente (no solo desde /admin, que es lo único que el layout protege)
 * y, por ejemplo, autopromoverse a admin o borrar todo el catálogo.
 */
async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autorizado.");

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) throw new Error("No autorizado.");
}

/** Un precio marcado "a consultar" en el form se guarda como NULL. */
function readPrice(formData: FormData, field: string): number | null {
  if (formData.get(`${field}_on_request`) === "on") return null;
  return Number(formData.get(field)) || 0;
}

type OrderableTable =
  | "books"
  | "servicios"
  | "packs"
  | "testimonios"
  | "announcements"
  | "faqs"
  | "galeria_fotos"
  | "tienda_categorias"
  | "vouchers";

/** Los productos nuevos se agregan arriba de todo, adelante del orden manual existente. */
async function topSortOrder(table: OrderableTable): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (data?.sort_order ?? 0) - 1;
}

/** Aplica el orden completo (drag-and-drop) reasignando sort_order según la posición. */
async function reorderTable(table: OrderableTable, orderedIds: string[]) {
  const supabase = await createClient();
  const results = await Promise.all(
    orderedIds.map((id, index) => supabase.from(table).update({ sort_order: index + 1 }).eq("id", id))
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
}

export async function createBook(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("books").insert({
    title: String(formData.get("title")),
    author: String(formData.get("author") || "") || null,
    description: String(formData.get("description") || "") || null,
    price: readPrice(formData, "price"),
    cover_url: String(formData.get("cover_url") || "") || null,
    file_path: String(formData.get("file_path") || "") || null,
    sort_order: await topSortOrder("books"),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/libros");
}

export async function reorderBooks(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("books", orderedIds);
  revalidatePath("/admin/libros");
}

export async function toggleBookActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("books").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/libros");
}

export async function deleteBook(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("books").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/libros");
}

export async function updateBook(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("books")
    .update({
      title: String(formData.get("title")),
      author: String(formData.get("author") || "") || null,
      description: String(formData.get("description") || "") || null,
      price: readPrice(formData, "price"),
      cover_url: String(formData.get("cover_url") || "") || null,
      file_path: String(formData.get("file_path") || "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/libros");
}

export async function createCurso(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase.from("cursos").insert({
    name: String(formData.get("name")),
    description: String(formData.get("description") || "") || null,
    price: readPrice(formData, "price"),
    duration: String(formData.get("duration") || "") || null,
    start_date: String(formData.get("start_date") || "") || null,
    start_time: String(formData.get("start_time") || "") || null,
    image_urls: imageUrls,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cursos");
}

export async function toggleCursoActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("cursos").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cursos");
}

export async function deleteCurso(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("cursos").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cursos");
}

export async function updateCurso(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase
    .from("cursos")
    .update({
      name: String(formData.get("name")),
      description: String(formData.get("description") || "") || null,
      price: readPrice(formData, "price"),
      duration: String(formData.get("duration") || "") || null,
      start_date: String(formData.get("start_date") || "") || null,
      start_time: String(formData.get("start_time") || "") || null,
      image_urls: imageUrls,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cursos");
}

export async function createServicio(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase.from("servicios").insert({
    name: String(formData.get("name")),
    description: String(formData.get("description") || "") || null,
    price: readPrice(formData, "price"),
    modalidad: String(formData.get("modalidad") || "ambas") as "online" | "presencial" | "ambas",
    image_urls: imageUrls,
    sort_order: await topSortOrder("servicios"),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/servicios");
  revalidatePath("/servicios");
}

export async function reorderServicios(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("servicios", orderedIds);
  revalidatePath("/admin/servicios");
}

export async function toggleServicioActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("servicios").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/servicios");
  revalidatePath("/servicios");
}

export async function deleteServicio(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("servicios").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/servicios");
  revalidatePath("/servicios");
}

export async function updateServicio(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase
    .from("servicios")
    .update({
      name: String(formData.get("name")),
      description: String(formData.get("description") || "") || null,
      price: readPrice(formData, "price"),
      modalidad: String(formData.get("modalidad") || "ambas") as "online" | "presencial" | "ambas",
      image_urls: imageUrls,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/servicios");
  revalidatePath("/servicios");
}

export async function createPack(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase.from("packs").insert({
    name: String(formData.get("name")),
    description: String(formData.get("description") || "") || null,
    price: readPrice(formData, "price"),
    sessions_count: Number(formData.get("sessions_count")) || null,
    duration_unit: String(formData.get("duration_unit") || "sesiones") as "sesiones" | "meses" | "semanas" | "dias" | "horas",
    image_urls: imageUrls,
    sort_order: await topSortOrder("packs"),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/formaciones");
  revalidatePath("/formaciones");
}

export async function reorderPacks(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("packs", orderedIds);
  revalidatePath("/admin/formaciones");
}

export async function togglePackActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("packs").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/formaciones");
  revalidatePath("/formaciones");
}

export async function deletePack(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("packs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/formaciones");
  revalidatePath("/formaciones");
}

export async function updatePack(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase
    .from("packs")
    .update({
      name: String(formData.get("name")),
      description: String(formData.get("description") || "") || null,
      price: readPrice(formData, "price"),
      sessions_count: Number(formData.get("sessions_count")) || null,
      duration_unit: String(formData.get("duration_unit") || "sesiones") as "sesiones" | "meses" | "semanas" | "dias" | "horas",
      image_urls: imageUrls,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/formaciones");
  revalidatePath("/formaciones");
}

/**
 * Devuelve { error } en vez de hacer throw: un error tirado (throw) desde una
 * Server Action llega al cliente redactado en producción ("An error occurred
 * in the Server Components render..."), así que el mensaje real de Postgrest/
 * Supabase (ej. una violación de RLS o de un constraint) queda invisible para
 * quien está usando el panel. Devolviéndolo como dato normal, el mensaje
 * llega intacto y el formulario lo puede mostrar tal cual.
 */
export async function createTestimonio(formData: FormData): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("testimonios").insert({
      client_name: String(formData.get("client_name")),
      quote: String(formData.get("quote")),
      photo_url: String(formData.get("photo_url") || "") || null,
      rating: Number(formData.get("rating")) || null,
      product_or_service: String(formData.get("product_or_service") || "") || null,
      purchase_month: String(formData.get("purchase_month") || "") || null,
      sort_order: await topSortOrder("testimonios"),
    });
    if (error) return { error: error.message };
    revalidatePath("/admin/testimonios");
    revalidatePath("/");
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Error desconocido." };
  }
}

export async function reorderTestimonios(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("testimonios", orderedIds);
  revalidatePath("/admin/testimonios");
}

export async function toggleTestimonioActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("testimonios").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/testimonios");
  revalidatePath("/");
}

export async function deleteTestimonio(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("testimonios").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/testimonios");
  revalidatePath("/");
}

export async function updateTestimonio(id: string, formData: FormData): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("testimonios")
      .update({
        client_name: String(formData.get("client_name")),
        quote: String(formData.get("quote")),
        photo_url: String(formData.get("photo_url") || "") || null,
        rating: Number(formData.get("rating")) || null,
        product_or_service: String(formData.get("product_or_service") || "") || null,
        purchase_month: String(formData.get("purchase_month") || "") || null,
      })
      .eq("id", id);
    if (error) return { error: error.message };
    revalidatePath("/admin/testimonios");
    revalidatePath("/");
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Error desconocido." };
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createBlogPost(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const title = String(formData.get("title"));
  const { error } = await supabase.from("blog_posts").insert({
    title,
    slug: slugify(String(formData.get("slug") || "") || title),
    excerpt: String(formData.get("excerpt") || "") || null,
    content: String(formData.get("content") || ""),
    cover_url: String(formData.get("cover_url") || "") || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
}

export async function toggleBlogPostActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("blog_posts").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
}

export async function deleteBlogPost(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("blog_posts").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
}

export async function updateBlogPost(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const title = String(formData.get("title"));
  const { error } = await supabase
    .from("blog_posts")
    .update({
      title,
      slug: slugify(String(formData.get("slug") || "") || title),
      excerpt: String(formData.get("excerpt") || "") || null,
      content: String(formData.get("content") || ""),
      cover_url: String(formData.get("cover_url") || "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
}

export async function createColorimetriaPost(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const title = String(formData.get("title"));
  const { error } = await supabase.from("colorimetria_posts").insert({
    title,
    slug: slugify(String(formData.get("slug") || "") || title),
    excerpt: String(formData.get("excerpt") || "") || null,
    content: String(formData.get("content") || ""),
    cover_url: String(formData.get("cover_url") || "") || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/colorimetria");
  revalidatePath("/colorimetria");
}

export async function toggleColorimetriaPostActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("colorimetria_posts").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/colorimetria");
  revalidatePath("/colorimetria");
}

export async function deleteColorimetriaPost(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("colorimetria_posts").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/colorimetria");
  revalidatePath("/colorimetria");
}

export async function updateColorimetriaPost(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const title = String(formData.get("title"));
  const { error } = await supabase
    .from("colorimetria_posts")
    .update({
      title,
      slug: slugify(String(formData.get("slug") || "") || title),
      excerpt: String(formData.get("excerpt") || "") || null,
      content: String(formData.get("content") || ""),
      cover_url: String(formData.get("cover_url") || "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/colorimetria");
  revalidatePath("/colorimetria");
}

export async function createFaq(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("faqs").insert({
    question: String(formData.get("question")),
    answer: String(formData.get("answer")),
    sort_order: await topSortOrder("faqs"),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function reorderFaqs(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("faqs", orderedIds);
  revalidatePath("/admin/faq");
}

export async function toggleFaqActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("faqs").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function deleteFaq(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("faqs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function updateFaq(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("faqs")
    .update({
      question: String(formData.get("question")),
      answer: String(formData.get("answer")),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function createDisponibilidad(formData: FormData) {
  await requireAdmin();
  const weekdays = formData.getAll("weekday").map(Number);
  if (weekdays.length === 0) throw new Error("Elegí al menos un día.");

  const start_time = String(formData.get("start_time"));
  const end_time = String(formData.get("end_time"));

  const supabase = await createClient();
  const { error } = await supabase
    .from("disponibilidad_semanal")
    .insert(weekdays.map((weekday) => ({ weekday, start_time, end_time })));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/agenda");
}

export async function toggleDisponibilidadActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("disponibilidad_semanal").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/agenda");
}

export async function deleteDisponibilidad(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("disponibilidad_semanal").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/agenda");
}

export async function createBloqueo(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("bloqueos_fecha").insert({
    start_at: String(formData.get("start_at")),
    end_at: String(formData.get("end_at")),
    reason: String(formData.get("reason") || "") || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/agenda");
}

export async function deleteBloqueo(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("bloqueos_fecha").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/agenda");
}

export async function cancelTurno(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("turnos").update({ status: "cancelado" }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/agenda");
}

export async function createDiscountCode(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const type = String(formData.get("discount_type") || "percent");
  const value = Number(formData.get("discount_value")) || 0;

  const { error } = await supabase.from("discount_codes").insert({
    code: String(formData.get("code")).trim().toUpperCase(),
    percent_off: type === "percent" ? value : null,
    amount_off: type === "amount" ? value : null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cupones");
}

export async function toggleDiscountCodeActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("discount_codes").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cupones");
}

export async function deleteDiscountCode(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("discount_codes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cupones");
}

export async function toggleUserAdmin(id: string, isAdmin: boolean) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({ is_admin: isAdmin }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/usuarios");
}

export async function createManualBookAccessCode(bookId: string, email: string) {
  await requireAdmin();
  const admin = createAdminClient();

  const { data: book } = await admin.from("books").select("title").eq("id", bookId).single();
  if (!book) throw new Error("Libro no encontrado.");

  const code = generateAccessCode();
  const { error } = await admin.from("book_access").insert({
    book_id: bookId,
    code,
    email_sent_to: email || null,
  });
  if (error) throw new Error(error.message);

  if (email) {
    await sendBookAccessCodeEmail({ to: email, bookTitle: book.title, code });
  }

  revalidatePath("/admin/libros");
  return code;
}

export async function createBookPromoCode(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("book_promo_codes").insert({
    book_id: String(formData.get("book_id")),
    code: String(formData.get("code")).trim().toUpperCase(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/codigos-libros");
}

export async function toggleBookPromoCodeActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("book_promo_codes").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/codigos-libros");
}

export async function deleteBookPromoCode(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("book_promo_codes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/codigos-libros");
}

export async function updateAboutPage(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("about_page").upsert({
    id: 1,
    photo_url: String(formData.get("photo_url") || "") || null,
    formacion_html: String(formData.get("formacion_html") || "") || null,
    filosofia_html: String(formData.get("filosofia_html") || "") || null,
    historia_html: String(formData.get("historia_html") || "") || null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/sobre-mi");
  revalidatePath("/sobre-mi");
}

/** Sube una o varias fotos de una: todas quedan en la misma categoría (y subcarpeta, si se indica). */
export async function createTiendaCategoria(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("tienda_categorias").insert({
    title: String(formData.get("title")),
    description: String(formData.get("description") || "") || null,
    href: String(formData.get("href")),
    emoji: String(formData.get("emoji") || "") || null,
    sort_order: await topSortOrder("tienda_categorias"),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tienda-categorias");
  revalidatePath("/tienda");
}

export async function reorderTiendaCategorias(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("tienda_categorias", orderedIds);
  revalidatePath("/admin/tienda-categorias");
  revalidatePath("/tienda");
}

export async function toggleTiendaCategoriaActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("tienda_categorias").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tienda-categorias");
  revalidatePath("/tienda");
}

export async function deleteTiendaCategoria(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("tienda_categorias").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tienda-categorias");
  revalidatePath("/tienda");
}

export async function updateTiendaCategoria(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("tienda_categorias")
    .update({
      title: String(formData.get("title")),
      description: String(formData.get("description") || "") || null,
      href: String(formData.get("href")),
      emoji: String(formData.get("emoji") || "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tienda-categorias");
  revalidatePath("/tienda");
}

export async function createVoucher(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("vouchers").insert({
    name: String(formData.get("name")),
    description: String(formData.get("description") || "") || null,
    price: readPrice(formData, "price"),
    image_url: String(formData.get("image_url") || "") || null,
    sort_order: await topSortOrder("vouchers"),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/vouchers");
  revalidatePath("/regalos");
}

export async function reorderVouchers(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("vouchers", orderedIds);
  revalidatePath("/admin/vouchers");
}

export async function toggleVoucherActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("vouchers").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/vouchers");
  revalidatePath("/regalos");
}

export async function deleteVoucher(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("vouchers").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/vouchers");
  revalidatePath("/regalos");
}

export async function updateVoucher(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("vouchers")
    .update({
      name: String(formData.get("name")),
      description: String(formData.get("description") || "") || null,
      price: readPrice(formData, "price"),
      image_url: String(formData.get("image_url") || "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/vouchers");
  revalidatePath("/regalos");
}

/**
 * La compra de un voucher se coordina por WhatsApp (todavía no hay pago
 * automático), así que es el admin quien le avisa a mano al sistema que se
 * vendió uno, completando comprador/a (y destinatario/a si es regalo). Desde
 * acá se dispara el mail con la imagen del voucher adjunta.
 */
export async function sendVoucherPurchaseEmail(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();

  const voucherId = String(formData.get("voucher_id"));
  const buyerName = String(formData.get("buyer_name") || "").trim();
  const buyerEmail = String(formData.get("buyer_email") || "").trim();
  const isGift = formData.get("is_gift") === "on";
  const recipientName = String(formData.get("recipient_name") || "").trim() || null;
  const recipientEmail = String(formData.get("recipient_email") || "").trim() || null;

  if (!buyerName || !buyerEmail) throw new Error("Completá el nombre y el email de quien compra.");
  if (isGift && !recipientEmail) throw new Error("Completá el email de la persona regalada.");

  const { data: voucher } = await admin.from("vouchers").select("*").eq("id", voucherId).single();
  if (!voucher) throw new Error("Voucher no encontrado.");

  let imageBase64: string | null = null;
  let imageFilename = "voucher.jpg";
  if (voucher.image_url) {
    try {
      const res = await fetch(voucher.image_url);
      if (res.ok) {
        const buffer = Buffer.from(await res.arrayBuffer());
        imageBase64 = buffer.toString("base64");
        imageFilename = voucher.image_url.split("/").pop() || imageFilename;
      }
    } catch (err) {
      console.error("No se pudo descargar la imagen del voucher para adjuntar", err);
    }
  }

  await sendVoucherEmail({
    to: buyerEmail,
    cc: isGift ? recipientEmail ?? undefined : undefined,
    buyerName,
    recipientName,
    isGift,
    voucherName: voucher.name,
    price: voucher.price,
    imageUrl: voucher.image_url,
    imageBase64,
    imageFilename,
  });
}

export async function createGaleriaFoto(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const category = String(formData.get("category") || "").trim();
  const subcategory = String(formData.get("subcategory") || "").trim() || null;
  const caption = String(formData.get("caption") || "") || null;
  const imageUrls = String(formData.get("image_urls") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (imageUrls.length === 0) throw new Error("Subí al menos una foto.");

  const baseSortOrder = await topSortOrder("galeria_fotos");
  const { error } = await supabase.from("galeria_fotos").insert(
    imageUrls.map((image_url, i) => ({
      category,
      subcategory,
      image_url,
      caption,
      sort_order: baseSortOrder - i,
    }))
  );
  if (error) throw new Error(error.message);
  revalidatePath("/admin/galeria");
  revalidatePath("/galeria");
}

/** Cambiar la categoría/subcarpeta acá es justamente cómo se "mueve" una foto de carpeta. */
export async function updateGaleriaFoto(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const imageUrl = String(formData.get("image_urls") || "").split(",")[0]?.trim();
  const { error } = await supabase
    .from("galeria_fotos")
    .update({
      category: String(formData.get("category") || "").trim(),
      subcategory: String(formData.get("subcategory") || "").trim() || null,
      image_url: imageUrl,
      caption: String(formData.get("caption") || "") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/galeria");
  revalidatePath("/galeria");
}

export async function toggleGaleriaFotoActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("galeria_fotos").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/galeria");
  revalidatePath("/galeria");
}

export async function deleteGaleriaFoto(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("galeria_fotos").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/galeria");
  revalidatePath("/galeria");
}

export async function reorderGaleriaFotos(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("galeria_fotos", orderedIds);
  revalidatePath("/admin/galeria");
}

/**
 * Novedades y promos de la home. create/update devuelven { error } en vez de
 * hacer throw por el mismo motivo que createTestimonio: en producción Next.js
 * oculta el mensaje de los errores tirados desde una Server Action.
 */
export async function createAnnouncement(formData: FormData): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("announcements").insert({
      tag: String(formData.get("tag") ?? ""),
      title: String(formData.get("title") ?? ""),
      href: String(formData.get("href") || "").trim() || null,
      color: String(formData.get("color") || "lila-suave"),
      sort_order: await topSortOrder("announcements"),
    });
    if (error) return { error: error.message };
    revalidatePath("/admin/novedades");
    revalidatePath("/");
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Error desconocido." };
  }
}

export async function updateAnnouncement(id: string, formData: FormData): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("announcements")
      .update({
        tag: String(formData.get("tag") ?? ""),
        title: String(formData.get("title") ?? ""),
        href: String(formData.get("href") || "").trim() || null,
        color: String(formData.get("color") || "lila-suave"),
      })
      .eq("id", id);
    if (error) return { error: error.message };
    revalidatePath("/admin/novedades");
    revalidatePath("/");
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Error desconocido." };
  }
}

export async function toggleAnnouncementActive(id: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("announcements").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/novedades");
  revalidatePath("/");
}

export async function deleteAnnouncement(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("announcements").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/novedades");
  revalidatePath("/");
}

export async function reorderAnnouncements(orderedIds: string[]) {
  await requireAdmin();
  await reorderTable("announcements", orderedIds);
  revalidatePath("/admin/novedades");
  revalidatePath("/");
}
