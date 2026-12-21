/**
 * Centro de notificaciones del encabezado.
 *
 * Arma recordatorios a partir de Mi Estantería: reserva por recoger
 * y préstamo por devolver. El icono muestra un punto cuando hay un aviso
 * nuevo y, al abrirlo, aparecen como alertas con el texto completo.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { getShelf } from '@/lib/api';
import { ShelfItem } from '@/lib/types';
import { useSessionStore } from '@/store/sessionStore';
import { cn, formatDate } from '@/lib/utils';

const CLAVE_SISTEMA = 'biblio-aviso-devolucion';

type Tono = 'reserva' | 'prestamo' | 'urgente';

interface Aviso {
  id: string;
  tono: Tono;
  titulo: string;
  cuerpo: string;
  detalle: string;
}

function hoyISO(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function soloDia(valor: string | null | undefined): string | null {
  if (!valor) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function diasHasta(dia: string): number {
  const hoy = new Date(`${hoyISO()}T12:00:00`);
  const meta = new Date(`${dia}T12:00:00`);
  return Math.round((meta.getTime() - hoy.getTime()) / 86_400_000);
}

function claveVistas(userId: string | null): string {
  return `biblio-notificaciones-vistas:${userId ?? 'anon'}`;
}

function leerVistas(userId: string | null): Set<string> {
  try {
    const raw = localStorage.getItem(claveVistas(userId));
    const ids = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function guardarVistas(userId: string | null, ids: Set<string>) {
  localStorage.setItem(claveVistas(userId), JSON.stringify([...ids]));
}

function avisosDesdeEstanteria(items: ShelfItem[]): Aviso[] {
  const avisos: Aviso[] = [];

  for (const item of items) {
    if (item.status === 'reservada') {
      const recogida = soloDia(item.fecha_recogida_programada ?? item.fecha_limite);
      if (!recogida) continue;
      const faltan = diasHasta(recogida);
      const devolucion = item.fecha_limite_devolucion
        ? formatDate(item.fecha_limite_devolucion)
        : null;
      const sede = item.sede_direccion
        ? `${item.sede_nombre} (${item.sede_direccion})`
        : item.sede_nombre;
      const cuando =
        faltan < 0
          ? `La fecha de recogida era el ${formatDate(recogida)}.`
          : faltan === 0
            ? `Debes recogerlo hoy, ${formatDate(recogida)}.`
            : faltan === 1
              ? `Debes recogerlo mañana, ${formatDate(recogida)}.`
              : `Debes recogerlo el ${formatDate(recogida)}.`;

      avisos.push({
        id: `${item.reservation_id}:recogida:${recogida}`,
        tono: faltan <= 1 ? 'urgente' : 'reserva',
        titulo: faltan <= 0 ? 'Tienes una reserva por recoger' : 'Tienes una reserva',
        cuerpo: `«${item.titulo}» está reservado en ${sede}. ${cuando}`,
        detalle: devolucion
          ? `Si lo recoges, debes devolverlo a más tardar el ${devolucion}.`
          : 'Si no lo recoges ese día, la reserva vence.',
      });
    }

    if (item.status === 'en_prestamo' && item.fecha_limite_devolucion) {
      const devolucion = soloDia(item.fecha_limite_devolucion);
      if (!devolucion) continue;
      const faltan = diasHasta(devolucion);
      const cuando =
        faltan < 0
          ? `El plazo venció el ${formatDate(devolucion)}.`
          : faltan === 0
            ? `Debes devolverlo hoy, ${formatDate(devolucion)}.`
            : faltan === 1
              ? `Debes devolverlo mañana, ${formatDate(devolucion)}.`
              : `Debes devolverlo a más tardar el ${formatDate(devolucion)}.`;

      avisos.push({
        id: `${item.reservation_id}:devolucion:${devolucion}`,
        tono: faltan <= 1 ? 'urgente' : 'prestamo',
        titulo: faltan < 0 ? 'Tienes un libro con devolución vencida' : 'Tienes un libro en préstamo',
        cuerpo: `Ya tienes «${item.titulo}». ${cuando}`,
        detalle: 'Puedes devolverlo en cualquier sede de la red. Cada día de retraso genera una multa de $1.000.',
      });
    }
  }

  return avisos;
}

const TONO: Record<Tono, { barra: string; fondo: string; etiqueta: string }> = {
  reserva: {
    barra: 'bg-terracota',
    fondo: 'bg-terracota/10 border-terracota/25',
    etiqueta: 'Reserva',
  },
  prestamo: {
    barra: 'bg-verde',
    fondo: 'bg-verde/10 border-verde/25',
    etiqueta: 'Préstamo',
  },
  urgente: {
    barra: 'bg-terracota',
    fondo: 'bg-terracota/15 border-terracota/40',
    etiqueta: 'Pronto',
  },
};

export const NotificationCenter: React.FC = () => {
  const userId = useSessionStore((s) => s.userId);
  const { data } = useQuery<ShelfItem[]>({
    queryKey: ['shelf'],
    queryFn: getShelf,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
  const avisos = useMemo(() => avisosDesdeEstanteria(data ?? []), [data]);
  const [abierto, setAbierto] = useState(false);
  const [vistas, setVistas] = useState<Set<string>>(() => leerVistas(userId));
  const caja = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hoy = hoyISO();

  useEffect(() => {
    setVistas(leerVistas(userId));
  }, [userId]);

  const hayNovedad = avisos.some((aviso) => !vistas.has(aviso.id));

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (evento: MouseEvent) => {
      const destino = evento.target as Node;
      const dentro =
        (caja.current && caja.current.contains(destino)) ||
        (panel.current && panel.current.contains(destino));
      if (!dentro) setAbierto(false);
    };
    const tecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', cerrar);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  useEffect(() => {
    if (avisos.length === 0 || typeof Notification === 'undefined') return;
    if (localStorage.getItem(CLAVE_SISTEMA) === hoy) return;

    const mostrar = () => {
      const primero = avisos[0];
      new Notification('Biblio', { body: `${primero.cuerpo} ${primero.detalle}` });
      localStorage.setItem(CLAVE_SISTEMA, hoy);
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

  const abrir = () => {
    setAbierto((prev) => {
      const siguiente = !prev;
      if (siguiente && avisos.length > 0) {
        const actualizadas = new Set(vistas);
        avisos.forEach((aviso) => actualizadas.add(aviso.id));
        setVistas(actualizadas);
        guardarVistas(userId, actualizadas);
      }
      return siguiente;
    });
  };

  const etiqueta = hayNovedad
    ? 'Notificaciones — tienes un aviso nuevo'
    : 'Notificaciones';

  return (
    <div className="relative" ref={caja}>
      <button
        type="button"
        onClick={abrir}
        title={etiqueta}
        aria-label={etiqueta}
        aria-expanded={abierto}
        aria-haspopup="dialog"
        className={cn(
          'relative w-9 h-9 flex items-center justify-center rounded-lg transition-colors',
          abierto
            ? 'bg-terracota/15 text-terracota'
            : 'text-ink-muted hover:text-ink hover:bg-paper-dark',
        )}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path
            d="M8 1.6a3.6 3.6 0 00-3.6 3.6v1.5c0 .7-.2 1.4-.6 2L3 10.2h10l-.8-1.5c-.4-.6-.6-1.3-.6-2V5.2A3.6 3.6 0 008 1.6z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M6.4 12.2a1.6 1.6 0 003.2 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {hayNovedad && (
          <span className="absolute top-1 right-1 flex h-2.5 w-2.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full rounded-full bg-terracota opacity-70 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-terracota border border-paper" />
          </span>
        )}
      </button>

      {createPortal(
        <AnimatePresence>
        {abierto && (
          <motion.div
            ref={panel}
            role="dialog"
            aria-label="Notificaciones"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="fixed right-3 top-14 z-40 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-ink-light/20 bg-paper shadow-xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-ink-light/10">
              <p className="text-2xs font-mono uppercase tracking-wider text-terracota">Avisos</p>
              <h2 className="font-display text-base text-ink">Tus notificaciones</h2>
            </div>

            <div className="max-h-[min(24rem,70dvh)] overflow-y-auto p-3 space-y-2">
              {avisos.length === 0 ? (
                <p className="px-1 py-6 text-sm text-ink-muted text-center">
                  No tienes reservas ni préstamos pendientes.
                </p>
              ) : (
                avisos.map((aviso, i) => {
                  const estilo = TONO[aviso.tono];
                  return (
                    <motion.article
                      key={aviso.id}
                      role="alert"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={cn('relative overflow-hidden rounded-xl border p-3 pl-4', estilo.fondo)}
                    >
                      <span className={cn('absolute inset-y-0 left-0 w-1', estilo.barra)} aria-hidden />
                      <p className="text-2xs font-mono uppercase tracking-wider text-ink-muted">
                        {estilo.etiqueta}
                      </p>
                      <h3 className="text-sm font-semibold text-ink mt-0.5">{aviso.titulo}</h3>
                      <p className="text-sm text-ink mt-1 leading-relaxed">{aviso.cuerpo}</p>
                      <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{aviso.detalle}</p>
                    </motion.article>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
};
