import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { BUTTON_PRIMARY, BUTTON_OUTLINE, RICH_TEXT } from "@/lib/ui";
import { sanitizeHtml } from "@/lib/sanitizeHtml";
import { novedadColorClass } from "@/lib/novedades";
import {
  IconPerfil,
  IconServicio,
  IconFormacion,
  IconGaleria,
  IconColorimetria,
  IconEstilo,
  IconTestimonio,
  IconBlog,
  IconBook,
  IconTienda,
  IconFaq,
  IconAgenda,
  IconInstagram,
} from "@/components/icons";
import { INSTAGRAM_ACCOUNTS } from "@/lib/seo";
import WelcomeGateOverlay from "@/components/WelcomeGateOverlay";
import TestimonioCard from "@/components/TestimonioCard";

const SECTIONS = [
  { href: "/sobre-mi", title: "Sobre mí", Icon: IconPerfil },
  { href: "/servicios", title: "Servicios", Icon: IconServicio },
  { href: "/formaciones", title: "Formaciones", Icon: IconFormacion },
  { href: "/galeria", title: "Galería", Icon: IconGaleria },
  { href: "/colorimetria", title: "Colorimetría", Icon: IconColorimetria },
  { href: "/estilo", title: "Test de estilo", Icon: IconEstilo },
  { href: "/testimonios", title: "Testimonios", Icon: IconTestimonio },
  { href: "/blog", title: "Blog", Icon: IconBlog },
  { href: "/libros", title: "Ebooks", Icon: IconBook },
  { href: "/tienda", title: "Tienda", Icon: IconTienda },
  { href: "/faq", title: "FAQ", Icon: IconFaq },
  { href: "/agenda", title: "Agendá tu turno", Icon: IconAgenda },
];

export default async function Home() {
  const supabase = await createClient();
  const { data: announcements } = await supabase
    .from("announcements")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });

  const { data: testimonios } = await supabase
    .from("testimonios")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .limit(3);

  return (
    <div>
      <WelcomeGateOverlay />

      <section className="bg-soft-bg">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 px-4 pb-10 pt-6 text-center sm:pt-8">
          <Image
            src="/logo-full.png"
            alt="María Isabel Sosa — Imagen y Crecimiento Personal"
            width={520}
            height={484}
            className="h-auto w-52 sm:w-64"
            priority
          />
          <h1 className="max-w-2xl font-serif text-3xl leading-tight sm:text-4xl">
            Imagen, autoconocimiento y presencia
          </h1>
          <p className="max-w-xl text-[#1a1a1a]/70">
            Asesoría de imagen y coaching personal, online y presencial:
            <br />
            la imagen como coherencia entre lo interno y lo externo.
          </p>
          <p className="font-script text-3xl text-lilac-deep">No te dejes para después.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/agenda" className={BUTTON_PRIMARY}>
              Agendá tu consulta
            </Link>
            <Link href="/servicios" className={BUTTON_OUTLINE}>
              Conocé los servicios
            </Link>
          </div>
        </div>
      </section>

      {announcements && announcements.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pt-10">
          <p className="mb-4 text-xs font-medium uppercase tracking-widest text-[#1a1a1a]/50">
            Novedades y promos
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {announcements.map((a) => {
              const content = (
                <>
                  <div
                    className={`mb-2 inline-block rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-widest text-[#1a1a1a] ${RICH_TEXT}`}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(a.tag) }}
                  />
                  <div
                    className={`font-serif text-lg ${RICH_TEXT}`}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(a.title) }}
                  />
                </>
              );
              const cardClass = `rounded-sm border border-black/10 ${novedadColorClass(a.color)} px-5 py-5`;
              return a.href ? (
                <Link
                  key={a.id}
                  href={a.href}
                  className={`${cardClass} transition hover:-translate-y-0.5 hover:shadow-sm`}
                >
                  {content}
                </Link>
              ) : (
                <div key={a.id} className={cardClass}>
                  {content}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-5xl px-4 pb-14 pt-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {SECTIONS.map(({ href, title, Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col items-center gap-2 rounded-sm border border-black/10 bg-white px-4 py-6 text-center transition hover:-translate-y-0.5 hover:shadow-sm"
            >
              <Icon className="h-7 w-7 text-lilac-deep" />
              <h2 className="font-serif text-base">{title}</h2>
            </Link>
          ))}
        </div>
      </section>

      {testimonios && testimonios.length > 0 && (
        <section className="bg-soft-bg">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <div className="rounded-sm border border-black/10 bg-white p-6 sm:p-10">
              <h2 className="mb-8 text-center font-serif text-2xl">Lo que dicen mis clientas</h2>
              <div className="grid gap-5 sm:grid-cols-3">
                {testimonios.map((t) => (
                  <TestimonioCard key={t.id} testimonio={t} />
                ))}
              </div>
              <p className="mt-8 text-center">
                <Link href="/testimonios" className="text-sm underline hover:text-lilac-deep">
                  Ver todos los testimonios
                </Link>
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="bg-soft-bg">
        <div className="mx-auto max-w-5xl px-4 py-12 text-center">
          <h2 className="font-serif text-2xl">Seguime en Instagram</h2>
          <p className="mt-2 text-[#1a1a1a]/70">Tips de imagen, colorimetría y novedades.</p>
          <a
            href={INSTAGRAM_ACCOUNTS[0].href}
            target="_blank"
            rel="noreferrer"
            className={`${BUTTON_OUTLINE} mt-5 inline-flex items-center gap-2`}
          >
            <IconInstagram className="h-5 w-5" />
            {INSTAGRAM_ACCOUNTS[0].label}
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="font-serif text-2xl">¿Lista para dar el siguiente paso?</h2>
        <p className="mt-3 text-[#1a1a1a]/70">Escribime y coordinamos tu primera consulta.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/agenda" className={BUTTON_PRIMARY}>
            Agendá tu consulta
          </Link>
        </div>
      </section>
    </div>
  );
}
