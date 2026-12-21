/**
 * Aviso de devolución.
 *
 * Al entrar al chat, recuerda la fecha en que hay que devolver cada libro
 * reservado o en préstamo. Si el navegador lo permite, también muestra
 * una notificación del sistema una vez al día.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getShelf } from '@/lib/api';
import { ShelfItem } from '@/lib/types';
import { formatDate } from '@/lib/utils';

const CLAVE = 'biblio-aviso-devolucion';

function pendientes(items: ShelfItem[]): ShelfItem[] {
  return items.filter(
    (item) =>
      (item.status === 'reservada' || item.status === 'en_prestamo') && item.fecha_limite_devolucion,
  );
}

function textoAviso(item: ShelfItem): string {
  const fecha = formatDate(item.fecha_limite_devolucion ?? '');
  if (item.status === 'en_prestamo') {
    return `Debes devolver «${item.titulo}» a más tardar el ${fecha}.`;
  }
  return `«${item.titulo}» está reservado. Cuando lo recojas, debes devolverlo a más tardar el ${fecha}.`;
}

export const ReturnNotice: React.FC = () => {
  const { data } = useQuery<ShelfItem[]>({
    queryKey: ['shelf'],
    queryFn: getShelf,
    refetchOnWindowFocus: true,
  });
  const avisos = useMemo(() => pendientes(data ?? []), [data]);
  const [cerrado, setCerrado] = useState(false);
  const hoy = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (avisos.length === 0 || typeof Notification === 'undefined') return;
    if (localStorage.getItem(CLAVE) === hoy) return;

    const mostrar = () => {
      const primero = avisos[0];
      new Notification('Biblio — devolución', { body: textoAviso(primero) });
      localStorage.setItem(CLAVE, hoy);
    };

    if (Notification.permission === 'granted') {
      mostrar();
      return;
    }
    if (Notification.permission === 'default') {
      Notification.requestPermission().then((permiso) => {
        if (permiso === 'granted') mostrar();
      });
    }
  }, [avisos, hoy]);

  if (cerrado || avisos.length === 0) return null;

  return (
    <div className="mx-3 sm:mx-4 mt-3 rounded-xl border border-terracota/30 bg-terracota/10 px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-terracota">
            Recordatorio de devolución
          </p>
          {avisos.map((item) => (
            <p key={item.reservation_id} className="text-sm text-ink">
              {textoAviso(item)}
            </p>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setCerrado(true)}
          className="text-xs text-ink-muted hover:text-ink"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
};
