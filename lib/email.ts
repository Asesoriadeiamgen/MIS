import { Resend } from "resend";
import { SITE_NAME, CONTACT_EMAIL } from "@/lib/seo";

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Falta RESEND_API_KEY en las variables de entorno.");
  }
  return new Resend(apiKey);
}

const FROM = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
export const ADMIN_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || CONTACT_EMAIL;

/**
 * Todo el mail que envía la página pasa por acá, para que siempre llegue
 * una copia a ADMIN_EMAIL (salvo que ya sea el destinatario directo).
 */
async function send(params: {
  to: string;
  cc?: string;
  subject: string;
  html: string;
  attachments?: { filename: string; content: string }[];
}) {
  const resend = getClient();
  const bcc = params.to === ADMIN_EMAIL ? undefined : ADMIN_EMAIL;

  const { data, error } = await resend.emails.send({
    from: FROM,
    to: params.to,
    cc: params.cc,
    bcc,
    subject: params.subject,
    html: params.html,
    attachments: params.attachments,
  });

  // El SDK de Resend no tira excepción cuando el envío falla: devuelve
  // { data: null, error }. Sin este chequeo, un rechazo (dominio sin
  // verificar, destinatario no permitido, etc.) se veía como éxito y el
  // mail nunca llegaba sin que nadie se enterara.
  if (error) {
    throw new Error(`Resend rechazó el envío a ${params.to}: ${error.message}`);
  }

  return data;
}

export async function sendBookAccessCodeEmail(params: {
  to: string;
  bookTitle: string;
  code: string;
}) {
  const readUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/libros`;

  return send({
    to: params.to,
    subject: `Tu código de acceso para "${params.bookTitle}"`,
    html: `
      <p>¡Gracias por tu compra!</p>
      <p>Tu código de acceso para <strong>${params.bookTitle}</strong> es:</p>
      <p style="font-size: 24px; font-weight: bold; letter-spacing: 2px;">${params.code}</p>
      <p>Ingresá a <a href="${readUrl}">${readUrl}</a>, buscá el libro y usá este código para desbloquearlo si no accedés automáticamente con tu cuenta.</p>
    `,
  });
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderId: string;
  total: number;
}) {
  return send({
    to: params.to,
    subject: `Confirmamos tu pedido #${params.orderId.slice(0, 8)}`,
    html: `
      <p>¡Gracias por tu compra!</p>
      <p>Confirmamos el pago de tu pedido por un total de $${params.total.toFixed(2)}.</p>
      <p>Podés ver el detalle en tu cuenta, sección "Mis pedidos".</p>
    `,
  });
}

export async function sendBirthdayEmail(params: {
  to: string;
  name: string;
  couponCode: string;
  percentOff: number;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  return send({
    to: params.to,
    subject: `¡Feliz cumpleaños${params.name ? `, ${params.name}` : ""}! 🎂`,
    html: `
      <div style="max-width: 480px; margin: 0 auto; padding: 40px 24px; background: #ffffff; border: 1px solid rgba(0,0,0,.08); font-family: Georgia, 'Times New Roman', serif; color: #1a1a1a;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="${siteUrl}/logo-full.png" alt="${SITE_NAME}" width="150" style="width: 150px; height: auto; display: inline-block;" />
        </div>
        <div style="text-align: center; margin-bottom: 20px;">
          <div style="display: inline-block; width: 56px; height: 56px; border-radius: 999px; background: #e4defa; line-height: 56px; font-size: 26px;">🎉</div>
        </div>
        <h1 style="text-align: center; font-size: 26px; font-weight: normal; margin: 0 0 16px;">
          ¡Feliz cumpleaños${params.name ? `, ${params.name}` : ""}!
        </h1>
        <p style="text-align: center; font-size: 15px; line-height: 1.6; color: #1a1a1acc;">
          En ${SITE_NAME} festejamos tu cumpleaños. Te deseamos un día hermoso, y un año repleto de buenas realizaciones.<br/>
          Gracias por ser parte de nuestra comunidad. 💜
        </p>
        <div style="text-align: center; margin: 28px 0; padding: 16px; border: 1px dashed rgba(43,38,34,.25);">
          <p style="margin: 0 0 8px; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #1a1a1a99;">Tu regalo</p>
          <p style="margin: 0; font-size: 22px; font-weight: bold; letter-spacing: 3px;">${params.percentOff}% OFF</p>
          <p style="margin: 10px 0 0; font-size: 18px; font-weight: bold; letter-spacing: 2px;">${params.couponCode}</p>
        </div>
        <p style="text-align: center; font-size: 12px; color: #1a1a1a99; margin: 0 0 8px;">
          Ingresá el código en el carrito al pagar. Válido para tu próxima compra, un solo uso.
        </p>
        <div style="text-align: center; margin-top: 8px;">
          <a href="${siteUrl}" style="display: inline-block; padding: 12px 28px; background: #1a1a1a; color: #fff; text-decoration: none; font-size: 12px; letter-spacing: 1px; text-transform: uppercase;">
            Visitá nuestro sitio
          </a>
        </div>
      </div>
    `,
  });
}

function formatARSPrice(value: number | null): string {
  if (value === null) return "";
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(
    value
  );
}

export async function sendVoucherEmail(params: {
  to: string;
  cc?: string;
  buyerName: string;
  recipientName: string | null;
  isGift: boolean;
  voucherName: string;
  price: number | null;
  imageUrl: string | null;
  imageBase64: string | null;
  imageFilename: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const bodyText = params.isGift
    ? `¡Gracias por tu compra, ${params.buyerName}! Le mandamos una copia de este mail a ${params.recipientName || "la persona que elegiste"} para que ya tenga su regalo.`
    : `¡Gracias por tu compra, ${params.buyerName}! Acá tenés tu voucher.`;

  return send({
    to: params.to,
    cc: params.cc,
    subject: params.isGift ? `Tu regalo de ${SITE_NAME} 🎁` : `Tu voucher de ${SITE_NAME}`,
    html: `
      <div style="max-width: 480px; margin: 0 auto; padding: 40px 24px; background: #ffffff; border: 1px solid rgba(0,0,0,.08); font-family: Georgia, 'Times New Roman', serif; color: #1a1a1a;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="${siteUrl}/logo-full.png" alt="${SITE_NAME}" width="150" style="width: 150px; height: auto; display: inline-block;" />
        </div>
        <div style="text-align: center; margin-bottom: 20px;">
          <div style="display: inline-block; width: 56px; height: 56px; border-radius: 999px; background: #e4defa; line-height: 56px; font-size: 26px;">${params.isGift ? "🎁" : "✨"}</div>
        </div>
        <h1 style="text-align: center; font-size: 26px; font-weight: normal; margin: 0 0 16px;">
          ${params.isGift ? "¡Tenés un regalo!" : "¡Gracias por tu compra!"}
        </h1>
        <p style="text-align: center; font-size: 15px; line-height: 1.6; color: #1a1a1acc;">
          ${bodyText}
        </p>
        ${
          params.imageUrl
            ? `<div style="text-align: center; margin: 28px 0;">
                <img src="${params.imageUrl}" alt="${params.voucherName}" width="400" style="width: 100%; max-width: 400px; height: auto; display: inline-block; border-radius: 4px;" />
              </div>`
            : ""
        }
        <div style="text-align: center; margin: 0 0 28px; padding: 16px; border: 1px dashed rgba(43,38,34,.25);">
          <p style="margin: 0 0 8px; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #1a1a1a99;">Voucher</p>
          <p style="margin: 0; font-size: 20px; font-weight: bold;">${params.voucherName}</p>
          ${params.price !== null ? `<p style="margin: 10px 0 0; font-size: 16px; color: #1a1a1a99;">${formatARSPrice(params.price)}</p>` : ""}
        </div>
        <p style="text-align: center; font-size: 12px; color: #1a1a1a99; margin: 0 0 8px;">
          Cualquier duda, escribinos por WhatsApp.
        </p>
        <div style="text-align: center; margin-top: 8px;">
          <a href="${siteUrl}" style="display: inline-block; padding: 12px 28px; background: #1a1a1a; color: #fff; text-decoration: none; font-size: 12px; letter-spacing: 1px; text-transform: uppercase;">
            Visitá nuestro sitio
          </a>
        </div>
      </div>
    `,
    attachments: params.imageBase64
      ? [{ filename: params.imageFilename, content: params.imageBase64 }]
      : undefined,
  });
}

const CUSTOMIZATION_LABELS: Record<string, string> = {
  color1: "Color 1",
  color2: "Color 2",
  quiereFrases: "¿Frases?",
  tipoFrase: "Tipo de frase",
  hojaEspecial: "Hoja/formulario especial",
  notas: "Notas para el diseño",
  color: "Color preferido",
  grabado: "Texto para grabar",
};

function customizationRowsHtml(customization: Record<string, unknown>) {
  return Object.entries(customization)
    .filter(([key]) => key !== "fotos")
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => {
      const label = CUSTOMIZATION_LABELS[key] || key;
      const display = typeof value === "boolean" ? (value ? "Sí" : "No") : String(value);
      return `<tr><td style="padding:4px 16px 4px 0; color:#1a1a1a99; font-size:13px; white-space:nowrap;">${label}</td><td style="padding:4px 0; font-size:13px;">${display}</td></tr>`;
    })
    .join("");
}

export async function sendCustomizationEmail(params: {
  to: string;
  orderId: string;
  itemTitle: string;
  customization: Record<string, unknown>;
  photoLinks: string[];
}) {
  const rows = customizationRowsHtml(params.customization);

  const photosHtml = params.photoLinks.length
    ? `<p style="margin:20px 0 6px; font-size:13px; font-weight:bold;">Fotos de referencia (${params.photoLinks.length}):</p>` +
      params.photoLinks
        .map(
          (url, i) =>
            `<a href="${url}" style="display:inline-block; margin:0 10px 6px 0; font-size:13px;">Ver foto ${i + 1}</a>`
        )
        .join("")
    : "";

  return send({
    to: params.to,
    subject: `Nueva personalización: ${params.itemTitle} (#${params.orderId.slice(0, 8)})`,
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; max-width: 520px;">
        <h2 style="font-weight: normal; margin: 0 0 4px;">${params.itemTitle}</h2>
        <p style="font-size: 12px; color: #1a1a1a99; margin: 0 0 16px;">Pedido #${params.orderId.slice(0, 8)}</p>
        <table style="border-collapse: collapse;">${rows}</table>
        ${photosHtml}
      </div>
    `,
  });
}

export async function sendAdminOrderNotificationEmail(params: {
  orderId: string;
  customerEmail: string;
  total: number;
  items: { title: string; quantity: number; unit_price: number }[];
}) {
  const itemsHtml = params.items
    .map(
      (i) =>
        `<tr><td style="padding:4px 16px 4px 0; font-size:13px;">${i.title} × ${i.quantity}</td><td style="padding:4px 0; font-size:13px; color:#1a1a1a99;">$${i.unit_price.toFixed(2)}</td></tr>`
    )
    .join("");

  return send({
    to: ADMIN_EMAIL,
    subject: `Nueva compra: pedido #${params.orderId.slice(0, 8)}`,
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; max-width: 520px;">
        <h2 style="font-weight: normal; margin: 0 0 4px;">Nueva compra confirmada</h2>
        <p style="font-size: 12px; color: #1a1a1a99; margin: 0 0 16px;">
          Pedido #${params.orderId.slice(0, 8)} — ${params.customerEmail}
        </p>
        <table style="border-collapse: collapse;">${itemsHtml}</table>
        <p style="margin-top: 16px; font-size: 15px; font-weight: bold;">Total: $${params.total.toFixed(2)}</p>
      </div>
    `,
  });
}

export async function sendTestimonioPendingNotificationEmail(params: {
  clientName: string;
  quote: string;
  rating: number | null;
}) {
  const adminUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/admin/testimonios`;

  return send({
    to: ADMIN_EMAIL,
    subject: `Nuevo testimonio para revisar — ${params.clientName}`,
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; max-width: 520px;">
        <h2 style="font-weight: normal; margin: 0 0 4px;">Nuevo testimonio para revisar</h2>
        <p style="font-size: 13px; color: #1a1a1a99; margin: 0 0 16px;">
          De: <strong>${params.clientName}</strong>${params.rating ? ` — ${"★".repeat(params.rating)}` : ""}
        </p>
        <p style="font-size: 14px; line-height: 1.6; border-left: 3px solid #e4defa; padding-left: 12px;">
          ${params.quote}
        </p>
        <p style="margin-top: 20px;">
          <a href="${adminUrl}" style="font-size: 13px;">Revisar en el panel de admin →</a>
        </p>
      </div>
    `,
  });
}

export async function sendTurnoConfirmationEmail(params: {
  to: string;
  clientName: string;
  servicioNombre: string | null;
  startAt: string;
}) {
  const when = new Date(params.startAt).toLocaleString("es-AR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "America/Argentina/Buenos_Aires",
  });

  return send({
    to: params.to,
    subject: `Turno confirmado — ${when}`,
    html: `
      <p>Hola ${params.clientName}, ¡tu turno quedó confirmado!</p>
      <p><strong>${when}</strong></p>
      ${params.servicioNombre ? `<p>Motivo de consulta: ${params.servicioNombre}</p>` : ""}
      <p>Cualquier cambio, escribinos por WhatsApp.</p>
    `,
  });
}

export async function sendTurnoAdminNotificationEmail(params: {
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  servicioNombre: string | null;
  startAt: string;
  notes: string | null;
}) {
  const when = new Date(params.startAt).toLocaleString("es-AR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "America/Argentina/Buenos_Aires",
  });

  return send({
    to: ADMIN_EMAIL,
    subject: `Nuevo turno reservado — ${when}`,
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; max-width: 520px;">
        <h2 style="font-weight: normal; margin: 0 0 4px;">Nuevo turno reservado</h2>
        <p style="font-size: 15px; font-weight: bold; margin: 8px 0;">${when}</p>
        <table style="border-collapse: collapse;">
          <tr><td style="padding:4px 16px 4px 0; color:#1a1a1a99; font-size:13px;">Nombre</td><td style="padding:4px 0; font-size:13px;">${params.clientName}</td></tr>
          <tr><td style="padding:4px 16px 4px 0; color:#1a1a1a99; font-size:13px;">Email</td><td style="padding:4px 0; font-size:13px;">${params.clientEmail}</td></tr>
          ${params.clientPhone ? `<tr><td style="padding:4px 16px 4px 0; color:#1a1a1a99; font-size:13px;">Teléfono</td><td style="padding:4px 0; font-size:13px;">${params.clientPhone}</td></tr>` : ""}
          ${params.servicioNombre ? `<tr><td style="padding:4px 16px 4px 0; color:#1a1a1a99; font-size:13px;">Motivo</td><td style="padding:4px 0; font-size:13px;">${params.servicioNombre}</td></tr>` : ""}
          ${params.notes ? `<tr><td style="padding:4px 16px 4px 0; color:#1a1a1a99; font-size:13px;">Notas</td><td style="padding:4px 0; font-size:13px;">${params.notes}</td></tr>` : ""}
        </table>
      </div>
    `,
  });
}

function formatARS(value: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export type WeeklyStats = {
  nuevosUsuarios: number;
  turnosNuevos: number;
  turnosConfirmados: number;
  turnosProximaSemana: number;
  pedidosNuevos: number;
  pedidosPagados: number;
  ingresos: number;
  codigosGenerados: number;
  codigosCanjeados: number;
  topProductos: [string, number][];
  totales: {
    usuarios: number;
    servicios: number;
    formaciones: number;
    cursos: number;
    ebooks: number;
    vouchers: number;
    testimonios: number;
    blogPosts: number;
    colorimetriaPosts: number;
  };
};

function statRow(label: string, value: string | number) {
  return `<tr><td style="padding:6px 16px 6px 0; font-size:14px; color:#1a1a1a99;">${label}</td><td style="padding:6px 0; font-size:14px; font-weight:bold; text-align:right;">${value}</td></tr>`;
}

function kpiCell(label: string, value: string | number, sub?: string) {
  return `<td width="33%" style="padding:6px;">
    <div style="background:#f6f3fd; border-radius:6px; padding:16px 8px; text-align:center;">
      <div style="font-size:30px; line-height:34px; color:#b00e0d; font-family:Georgia,'Times New Roman',serif;">${value}</div>
      <div style="font-size:12px; font-weight:bold; margin-top:4px; color:#1a1a1a;">${label}</div>
      ${sub ? `<div style="font-size:11px; color:#1a1a1a99; margin-top:2px;">${sub}</div>` : ""}
    </div>
  </td>`;
}

function sectionTitle(text: string) {
  return `<h2 style="font-family:Georgia,'Times New Roman',serif; font-size:18px; font-weight:normal; color:#b00e0d; margin:28px 0 10px; padding-bottom:6px; border-bottom:1px solid #b00e0d;">${text}</h2>`;
}

function dataRows(rows: [string, string | number][]) {
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows
    .map(
      ([l, v], i) =>
        `<tr style="background:${i % 2 ? "#faf7f7" : "#ffffff"};"><td style="padding:9px 12px; font-size:14px; color:#1a1a1a;">${l}</td><td style="padding:9px 12px; font-size:14px; font-weight:bold; text-align:right; color:#1a1a1a;">${v}</td></tr>`
    )
    .join("")}</table>`;
}

function formatShortDate(d: Date) {
  return d.toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });
}

export function buildWeeklyReportHtml(s: WeeklyStats): { html: string; range: string } {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
  const range = `${formatShortDate(start)} al ${formatShortDate(end)}`;

  const topProductosHtml = s.topProductos.length
    ? dataRows(s.topProductos.map(([title, qty]) => [title, `${qty} u.`]))
    : `<p style="font-size:13px; color:#1a1a1a99; margin:4px 0 0;">Sin ventas esta semana.</p>`;

  const html = `
      <div style="background:#f3f1f6; padding:24px 12px; font-family:Arial,Helvetica,sans-serif; color:#1a1a1a;">
        <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden;">
          <div style="text-align:center; padding:28px 24px 8px;">
            <img src="${siteUrl}/logo-full.png" alt="${SITE_NAME}" width="140" style="width:140px; height:auto; display:inline-block;" />
          </div>
          <div style="text-align:center; padding:4px 24px 24px;">
            <h1 style="font-family:Georgia,'Times New Roman',serif; font-size:26px; font-weight:normal; margin:8px 0 4px;">Reporte semanal</h1>
            <p style="font-size:13px; color:#1a1a1a99; margin:0;">${range}</p>
          </div>

          <div style="padding:0 18px 8px;">
            <table width="100%" cellpadding="0" cellspacing="0"><tr>
              ${kpiCell("Turnos reservados", s.turnosNuevos, "esta semana")}
              ${kpiCell("Pedidos pagados", s.pedidosPagados, "esta semana")}
              ${kpiCell("Ingresos", formatARS(s.ingresos), "pedidos pagados")}
            </tr><tr>
              ${kpiCell("Clientas nuevas", s.nuevosUsuarios, "cuentas creadas")}
              ${kpiCell("Próximos turnos", s.turnosProximaSemana, "próximos 7 días")}
              ${kpiCell("Pedidos nuevos", s.pedidosNuevos, "iniciados")}
            </tr></table>
          </div>

          <div style="padding:0 30px 8px;">
            ${sectionTitle("Agenda y turnos")}
            ${dataRows([
              ["Turnos reservados esta semana", s.turnosNuevos],
              ["Turnos confirmados", s.turnosConfirmados],
              ["Turnos agendados para los próximos 7 días", s.turnosProximaSemana],
            ])}

            ${sectionTitle("Ventas")}
            ${dataRows([
              ["Pedidos nuevos", s.pedidosNuevos],
              ["Pedidos pagados", s.pedidosPagados],
              ["Ingresos (pedidos pagados)", formatARS(s.ingresos)],
              ["Códigos de ebook generados", s.codigosGenerados],
              ["Códigos de ebook canjeados", s.codigosCanjeados],
            ])}
            <p style="font-size:13px; font-weight:bold; margin:16px 0 6px;">Lo más vendido de la semana</p>
            ${topProductosHtml}

            ${sectionTitle("Visitas al sitio")}
            <p style="font-size:13px; color:#1a1a1a99; margin:0; line-height:1.6;">
              Las visitas y las páginas más vistas se podrán ver acá en cuanto quede activo Google Analytics.
            </p>

            ${sectionTitle("Tu sitio hoy")}
            ${dataRows([
              ["Clientas registradas", s.totales.usuarios],
              ["Servicios activos", s.totales.servicios],
              ["Formaciones activas", s.totales.formaciones],
              ["Testimonios publicados", s.totales.testimonios],
              ["Artículos de Colorimetría", s.totales.colorimetriaPosts],
              ["Notas del Blog", s.totales.blogPosts],
              ["Vouchers de regalo activos", s.totales.vouchers],
            ])}
          </div>

          <div style="text-align:center; padding:24px 24px 8px;">
            <a href="${siteUrl}/admin" style="display:inline-block; padding:12px 28px; background:#1a1a1a; color:#ffffff; text-decoration:none; font-size:12px; letter-spacing:1px; text-transform:uppercase;">Entrar al panel</a>
          </div>
          <p style="font-size:11px; color:#1a1a1a80; text-align:center; padding:12px 30px 28px; margin:0; line-height:1.6;">
            Te llega todos los lunes. Adjuntamos también el backup completo de la base de datos (archivo JSON), por si alguna vez hace falta restaurar algo.
          </p>
        </div>
      </div>
    `;
  return { html, range };
}

export async function sendBackupEmail(params: {
  to: string;
  jsonContent: string;
  dateLabel: string;
  stats: WeeklyStats;
}) {
  const { html, range } = buildWeeklyReportHtml(params.stats);
  return send({
    to: params.to,
    subject: `Tu reporte semanal — ${SITE_NAME} (${range})`,
    html,
    attachments: [
      {
        filename: `backup-${params.dateLabel}.json`,
        content: Buffer.from(params.jsonContent).toString("base64"),
      },
    ],
  });
}
