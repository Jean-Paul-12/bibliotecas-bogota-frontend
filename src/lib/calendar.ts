/**
 * Recordatorios de calendario para reservas y devoluciones.
 *
 * Genera un enlace de Google Calendar y un archivo `.ics` (compatible con
 * Apple Calendar, Outlook, etc.). Todo ocurre en el navegador: no se envía
 * ningún dato a terceros.
 */

/** Datos mínimos de un recordatorio. */
export interface CalendarReminder {
  /** Título del evento. */
  title: string;
  /** Descripción (texto plano). */
  description: string;
  /** Lugar (sede y dirección). */
  location: string;
  /** Fecha del recordatorio (ISO). El evento dura 1 hora. */
  dateISO: string;
}

/** Formatea una fecha en UTC al formato `YYYYMMDDTHHMMSSZ` de iCalendar. */
function toIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Rango del evento: desde la fecha dada, 1 hora de duración. */
function eventRange(dateISO: string): { start: Date; end: Date } {
  const start = new Date(dateISO);
  return { start, end: new Date(start.getTime() + 60 * 60 * 1000) };
}

/**
 * Enlace "Agregar a Google Calendar".
 * @param reminder - Datos del recordatorio.
 * @returns URL para abrir en una pestaña nueva.
 */
export function googleCalendarUrl(reminder: CalendarReminder): string {
  const { start, end } = eventRange(reminder.dateISO);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: reminder.title,
    details: reminder.description,
    location: reminder.location,
    dates: `${toIcsDate(start)}/${toIcsDate(end)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Escapa texto según RFC 5545. */
function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/**
 * Descarga un archivo `.ics` con el recordatorio (incluye alarma 1 día antes).
 * @param reminder - Datos del recordatorio.
 * @param filename - Nombre del archivo sin extensión.
 */
export function downloadIcs(reminder: CalendarReminder, filename = 'recordatorio-biblioteca'): void {
  const { start, end } = eventRange(reminder.dateISO);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bibliotecas Bogota//Reservas//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@bibliotecas-bogota`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${icsEscape(reminder.title)}`,
    `DESCRIPTION:${icsEscape(reminder.description)}`,
    `LOCATION:${icsEscape(reminder.location)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(reminder.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Lleva una fecha límite a las 9:00 a. m. (hora local) de ese mismo día. */
function atNineAm(iso: string): string {
  // Una fecha sola (YYYY-MM-DD) se interpreta en hora local, no en UTC.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T09:00:00`) : new Date(iso);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) d.setHours(9, 0, 0, 0);
  return d.toISOString();
}

/**
 * Recordatorio para recoger un libro reservado.
 * @param titulo - Título del libro.
 * @param sede - Nombre de la sede.
 * @param direccion - Dirección de la sede (opcional).
 * @param limiteISO - Fecha límite de recogida.
 */
export function pickupReminder(
  titulo: string,
  sede: string,
  direccion: string | null | undefined,
  limiteISO: string,
): CalendarReminder {
  return {
    title: `Recoger «${titulo}»`,
    description: `Tu reserva de «${titulo}» vence hoy. Recógela en ${sede} con tu carné de la red.`,
    location: direccion ? `${sede}, ${direccion}, Bogotá` : `${sede}, Bogotá`,
    dateISO: atNineAm(limiteISO),
  };
}

/**
 * Recordatorio para devolver un libro prestado.
 * @param titulo - Título del libro.
 * @param limiteISO - Fecha límite de devolución.
 */
export function returnReminder(titulo: string, limiteISO: string): CalendarReminder {
  return {
    title: `Devolver «${titulo}»`,
    description: `Hoy vence el préstamo de «${titulo}». Puedes devolverlo en cualquier sede de la red. Cada día de retraso genera multa de $1.000.`,
    location: 'Cualquier sede de la Red de Bibliotecas, Bogotá',
    dateISO: atNineAm(limiteISO),
  };
}
