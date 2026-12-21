/**
 * Panel lateral "Mi Estantería".
 *
 * Muestra todas las reservas del usuario con su estado en el ciclo de vida:
 *
 * - **Reservado** (`reservada`): confirmado, por recoger en la sede (3 días).
 * - **En posesión** (`en_prestamo`): ya lo recogiste; debes devolverlo en 15 días.
 * - **Devuelto** (`devuelta`): préstamo cerrado.
 * - Cancelado / Vencido: reservas que no llegaron a recogerse.
 *
 * Como la prueba es una simulación, desde aquí se puede "recoger" y "devolver"
 * un libro y agregar recordatorios al calendario.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getShelf, rescheduleReservation, updateReservationStatus } from '@/lib/api';
import { pickupReminder, returnReminder } from '@/lib/calendar';
import { ReservaAccion, ReservaStatus, ShelfItem } from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';
import { CalendarButtons } from './CalendarButtons';

interface ShelfPanelProps {
  onClose: () => void;
}

type Filtro = 'todos' | ReservaStatus;

/** Etiqueta, estilo y ayuda de cada estado. */
const STATUS_META: Record<ReservaStatus, { label: string; hint: string; className: string }> = {
  reservada: {
    label: 'Reservado',
    hint: 'Por recoger',
    className: 'bg-terracota/10 text-terracota border-terracota/30',
  },
  en_prestamo: {
    label: 'En posesión',
    hint: 'En préstamo',
    className: 'bg-verde/10 text-verde border-verde/30',
  },
  devuelta: {
    label: 'Devuelto',
    hint: 'Préstamo cerrado',
    className: 'bg-ink-light/10 text-ink-muted border-ink-light/30',
  },
  cancelada: {
    label: 'Cancelado',
    hint: 'No se recogió',
    className: 'bg-ink-light/10 text-ink-muted border-ink-light/30',
  },
  vencida: {
    label: 'Vencido',
    hint: 'Plazo de recogida agotado',
    className: 'bg-ink-light/10 text-ink-muted border-ink-light/30',
  },
};

const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'reservada', label: 'Reservados' },
  { id: 'en_prestamo', label: 'En posesión' },
  { id: 'devuelta', label: 'Devueltos' },
];

/** Días (redondeados hacia arriba) que faltan para una fecha ISO. */
function diasRestantes(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

/** Panel de Mi Estantería: reservas del usuario y su estado. */
export const ShelfPanel: React.FC<ShelfPanelProps> = ({ onClose }) => {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const { data: items, isLoading } = useQuery<ShelfItem[]>({
    queryKey: ['shelf'],
    queryFn: getShelf,
  });

  const visibles = (items ?? []).filter((i) => filtro === 'todos' || i.status === filtro);
  const count = (s: ReservaStatus) => (items ?? []).filter((i) => i.status === s).length;

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={cn(
        'fixed inset-y-0 right-0 w-[92vw] max-w-md bg-paper border-l border-ink-light/20',
        'z-30 flex flex-col overflow-hidden shadow-xl',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-ink-light/10">
        <div>
          <p className="text-2xs font-mono text-terracota uppercase tracking-widest">Mi colección</p>
          <h2 className="font-display text-lg text-ink">Mi Estantería</h2>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-paper-dark transition-colors"
          aria-label="Cerrar estantería"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M11 3L3 11M3 3l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Filtros por estado */}
      {!!items?.length && (
        <div className="flex gap-1.5 px-4 py-2.5 border-b border-ink-light/10 overflow-x-auto">
          {FILTROS.map((f) => {
            const n = f.id === 'todos' ? items.length : count(f.id);
            return (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={cn(
                  'flex-shrink-0 px-2.5 py-1 text-2xs font-mono rounded-full border transition-colors',
                  filtro === f.id
                    ? 'bg-ink text-paper border-ink'
                    : 'border-ink-light/30 text-ink-muted hover:bg-paper-dark',
                )}
              >
                {f.label} · {n}
              </button>
            );
          })}
        </div>
      )}

      {/* Contenido */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {isLoading ? (
          <SkeletonList />
        ) : !items?.length ? (
          <EmptyShelf />
        ) : visibles.length === 0 ? (
          <p className="text-sm text-ink-muted text-center py-8">No hay libros en este estado.</p>
        ) : (
          <div className="space-y-3">
            {visibles.map((item) => (
              <ShelfCard key={item.reservation_id} item={item} />
            ))}
          </div>
        )}
        {!!items?.length && (
          <p className="text-2xs text-ink-muted/60 font-mono text-center mt-4">
            Simulación: recoger y devolver se marcan desde aquí.
          </p>
        )}
      </div>
    </motion.aside>
  );
};

const ShelfCard: React.FC<{ item: ShelfItem }> = ({ item }) => {
  const queryClient = useQueryClient();
  const meta = STATUS_META[item.status] ?? STATUS_META.reservada;

  const mutation = useMutation({
    mutationFn: (accion: ReservaAccion) => updateReservationStatus(item.reservation_id, accion),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelf'] });
      queryClient.invalidateQueries({ queryKey: ['passport'] });
    },
  });

  const inactive = item.status === 'cancelada' || item.status === 'vencida';
  const limite =
    item.status === 'reservada'
      ? item.fecha_limite
      : item.status === 'en_prestamo'
        ? item.fecha_limite_devolucion
        : null;
  const dias = limite ? diasRestantes(limite) : null;

  return (
    <div
      className={cn(
        // Fondo basado en el tema (no blanco fijo): se ve bien en modo claro y oscuro
        'border border-ink-light/25 rounded-xl p-3 bg-paper-dark/60 shadow-sm',
        inactive && 'opacity-70',
      )}
    >
      <div className="flex items-start gap-2">
        <div
          className={cn(
            'w-1 self-stretch rounded-full flex-shrink-0',
            item.status === 'en_prestamo' ? 'bg-verde/50' : 'bg-terracota/40',
          )}
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-display font-semibold text-ink leading-tight">{item.titulo}</p>
          {item.autor && <p className="text-xs text-ink-soft italic mt-0.5">{item.autor}</p>}
          <p className="text-xs text-ink-muted mt-0.5">📍 {item.sede_nombre}</p>
        </div>
        <span
          className={cn(
            'flex-shrink-0 inline-flex flex-col items-end text-2xs font-mono uppercase',
            'tracking-wider px-2 py-0.5 rounded-sm border leading-tight',
            meta.className,
          )}
          title={meta.hint}
        >
          {meta.label}
        </span>
      </div>

      {/* Línea de tiempo */}
      <ul className="mt-2.5 ml-3 space-y-0.5 text-2xs font-mono text-ink-soft">
        {item.fecha_reserva && <li>Reservado el {formatDate(item.fecha_reserva)}</li>}
        {item.status === 'reservada' && (item.fecha_recogida_programada || item.fecha_limite) && (
          <li className="text-ink">
            Recoger el {formatDate(item.fecha_recogida_programada ?? item.fecha_limite ?? '')}
          </li>
        )}
        {item.status === 'reservada' && item.fecha_limite_devolucion && (
          <li>Devolver a más tardar el {formatDate(item.fecha_limite_devolucion)}</li>
        )}
        {item.status === 'reservada' && item.fecha_limite_devolucion && (
          <li className="pt-1">
            <CalendarButtons
              reminder={returnReminder(item.titulo, item.fecha_limite_devolucion)}
              filename={`devolver-${item.titulo.slice(0, 30)}`}
            />
          </li>
        )}
        {item.fecha_recogida && <li>Recogido el {formatDate(item.fecha_recogida)}</li>}
        {item.status === 'en_prestamo' && item.fecha_limite_devolucion && (
          <li className="text-ink">Devolver antes del {formatDate(item.fecha_limite_devolucion)}</li>
        )}
        {item.fecha_devuelta && <li>Devuelto el {formatDate(item.fecha_devuelta)}</li>}
        {item.status === 'vencida' && <li>No se recogió a tiempo</li>}
        {dias !== null && (
          <li className={cn(dias <= 1 ? 'text-terracota font-semibold' : 'text-ink-muted')}>
            {dias <= 0 ? 'Vence hoy' : dias === 1 ? 'Queda 1 día' : `Quedan ${dias} días`}
          </li>
        )}
      </ul>

      {/* Acciones del ciclo de vida (simuladas) */}
      {item.status === 'reservada' && (
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <button
              onClick={() => mutation.mutate('recoger')}
              disabled={mutation.isPending}
              className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-verde text-white hover:bg-verde-dark disabled:opacity-50 transition-colors"
            >
              Simular recogida
            </button>
            <button
              onClick={() => mutation.mutate('cancelar')}
              disabled={mutation.isPending}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-ink-light/30 text-ink-soft hover:bg-paper-dark disabled:opacity-50 transition-colors"
            >
              Cancelar
            </button>
          </div>
          {(item.fecha_recogida_programada || item.fecha_limite) && (
            <CalendarButtons
              reminder={pickupReminder(
                item.titulo,
                item.sede_nombre,
                item.sede_direccion,
                item.fecha_recogida_programada ?? item.fecha_limite ?? '',
              )}
              filename={`recoger-${item.titulo.slice(0, 30)}`}
            />
          )}
          <ReagendarControl reservationId={item.reservation_id} fechaActual={item.fecha_recogida_programada} />
        </div>
      )}

      {item.status === 'en_prestamo' && (
        <div className="mt-3 space-y-2">
          <button
            onClick={() => mutation.mutate('devolver')}
            disabled={mutation.isPending}
            className="w-full py-1.5 text-xs font-medium rounded-lg bg-terracota text-white hover:bg-terracota-dark disabled:opacity-50 transition-colors"
          >
            Simular devolución
          </button>
          {item.fecha_limite_devolucion && (
            <CalendarButtons
              reminder={returnReminder(item.titulo, item.fecha_limite_devolucion)}
              filename={`devolver-${item.titulo.slice(0, 30)}`}
            />
          )}
        </div>
      )}

      {mutation.isError && (
        <p className="text-2xs text-terracota mt-2">No se pudo actualizar. Intenta de nuevo.</p>
      )}
    </div>
  );
};

/** Cambia el día de recogida si la reserva todavía no se retiró. */
const ReagendarControl: React.FC<{ reservationId: string; fechaActual: string | null }> = ({
  reservationId,
  fechaActual,
}) => {
  const queryClient = useQueryClient();
  const [abierto, setAbierto] = useState(false);
  const [fecha, setFecha] = useState(fechaActual ?? '');
  const [aceptacion, setAceptacion] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (acepta: boolean) => rescheduleReservation(reservationId, fecha, acepta),
    onSuccess: () => {
      setAbierto(false);
      setAceptacion(null);
      queryClient.invalidateQueries({ queryKey: ['shelf'] });
    },
    onError: (error: { response?: { data?: { detail?: string | { codigo?: string; mensaje?: string } } } }) => {
      const detail = error.response?.data?.detail;
      if (detail && typeof detail === 'object' && detail.codigo === 'requiere_aceptacion') {
        setAceptacion(detail.mensaje ?? null);
      }
    },
  });

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="text-xs text-terracota hover:text-terracota-dark font-medium"
      >
        Reagendar recogida
      </button>
    );
  }

  const hoy = new Date();
  const min = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  return (
    <div className="space-y-1.5">
      <input
        type="date"
        value={fecha}
        min={min}
        onChange={(e) => {
          setFecha(e.target.value);
          setAceptacion(null);
        }}
        className="w-full text-xs bg-paper border border-ink-light/30 rounded-lg px-2 py-1.5 text-ink"
        aria-label="Nueva fecha de recogida"
      />
      {aceptacion && <p className="text-2xs text-ink">{aceptacion}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!fecha || mutation.isPending}
          onClick={() => mutation.mutate(Boolean(aceptacion))}
          className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-ink text-paper disabled:opacity-50"
        >
          {mutation.isPending ? 'Guardando…' : aceptacion ? 'Acepto devolver antes' : 'Guardar fecha'}
        </button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="px-3 py-1.5 text-xs rounded-lg border border-ink-light/30 text-ink-soft"
        >
          Cerrar
        </button>
      </div>
      {mutation.isError && !aceptacion && (
        <p className="text-2xs text-terracota">
          {typeof (mutation.error as { response?: { data?: { detail?: unknown } } })?.response?.data
            ?.detail === 'string'
            ? ((mutation.error as { response?: { data?: { detail?: string } } }).response?.data
                ?.detail ?? 'No se pudo reagendar.')
            : 'No se pudo reagendar. Puede que esa fecha ya esté reservada.'}
        </p>
      )}
    </div>
  );
};

const EmptyShelf: React.FC = () => (
  <div className="text-center py-10">
    <div className="w-12 h-12 bg-ink-light/10 rounded-full flex items-center justify-center mx-auto mb-3">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="2" y="2" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7 10h6M7 14h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M7 6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
    <p className="text-sm text-ink-muted">Tu estantería está vacía.</p>
    <p className="text-xs text-ink-muted/70 mt-1">Pídele al asistente «reserva el primero» para verlo aquí.</p>
  </div>
);

const SkeletonList: React.FC = () => (
  <div className="space-y-3">
    {[1, 2, 3].map((i) => (
      <div key={i} className="border border-ink-light/20 rounded-xl p-3 animate-pulse">
        <div className="h-4 bg-ink-light/20 rounded w-3/4 mb-2" />
        <div className="h-3 bg-ink-light/10 rounded w-1/2" />
      </div>
    ))}
  </div>
);
