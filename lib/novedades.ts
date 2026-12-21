/**
 * Colores de fondo disponibles para las tarjetas de "Novedades y promos",
 * tomados de la paleta de la marca (lila suave, lila, rojo suave, etc.).
 * Se guarda la clave (`value`) en la base y acá se resuelve a clases de
 * Tailwind; las clases están escritas completas para que Tailwind las detecte.
 */
export const NOVEDAD_COLORS = [
  { value: "lila-suave", label: "Lila suave", className: "bg-soft-bg" },
  { value: "lila", label: "Lila", className: "bg-soft-bg-deep" },
  { value: "rosado", label: "Rosado", className: "bg-[#f7dede]" },
  { value: "gris", label: "Gris claro", className: "bg-[#efefef]" },
  { value: "blanco", label: "Blanco", className: "bg-white" },
] as const;

export const DEFAULT_NOVEDAD_COLOR = NOVEDAD_COLORS[0].value;

export function novedadColorClass(value: string): string {
  return (NOVEDAD_COLORS.find((c) => c.value === value) ?? NOVEDAD_COLORS[0]).className;
}

export function novedadColorLabel(value: string): string {
  return NOVEDAD_COLORS.find((c) => c.value === value)?.label ?? value;
}
