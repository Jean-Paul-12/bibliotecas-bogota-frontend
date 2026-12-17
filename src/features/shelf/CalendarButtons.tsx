/**
 * Botones para agregar un recordatorio al calendario del usuario.
 *
 * Ofrece Google Calendar (enlace) y un archivo `.ics` (Apple, Outlook, etc.).
 */

import React from 'react';
import { CalendarReminder, downloadIcs, googleCalendarUrl } from '@/lib/calendar';
import { cn } from '@/lib/utils';

interface CalendarButtonsProps {
  /** Datos del recordatorio a crear. */
  reminder: CalendarReminder;
  /** Nombre del archivo `.ics` (sin extensión). */
  filename?: string;
  className?: string;
}

/** Par de botones "Google Calendar" / ".ics" para un recordatorio. */
export const CalendarButtons: React.FC<CalendarButtonsProps> = ({
  reminder,
  filename,
  className,
}) => {
  const base =
    'inline-flex items-center gap-1 px-2.5 py-1.5 text-2xs font-medium rounded-lg border ' +
    'border-ink-light/30 text-ink-soft hover:bg-paper-dark transition-colors';
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      <a
        href={googleCalendarUrl(reminder)}
        target="_blank"
        rel="noopener noreferrer"
        className={base}
      >
        📅 Google Calendar
      </a>
      <button type="button" onClick={() => downloadIcs(reminder, filename)} className={base}>
        ⬇ Apple / Outlook (.ics)
      </button>
    </div>
  );
};
