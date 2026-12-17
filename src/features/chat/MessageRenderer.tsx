/**
 * Renderizador de mensajes del asistente según la intención detectada.
 *
 * Renderiza componentes especializados según el `intent` del AgentResponse:
 * - buscar_libro: lista numerada de BookCards con flip
 * - disponibilidad: tabla de sedes con sellos de estado
 * - reglamento: cita con sección fuente
 * - reserva: tarjeta con botones Confirmar/Cancelar (HITL)
 * - sede_cercana: mensaje con distancia + mapa
 * - recomendacion: carrusel de recomendaciones
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AgentResponse, LibroResultado, ReservationResponse, SedeMapaItem } from '@/lib/types';
import { BookCard } from '@/components/ui/BookCard';
import { LibraryMap } from '@/features/map/LibraryMap';
import { SedesPanel, sedeIntroText } from '@/features/sedes/SedesPanel';
import { ReglamentoPanel } from '@/features/reglamento/ReglamentoPanel';
import { confirmReservation, cancelReservation, listSedes } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import { pickupReminder } from '@/lib/calendar';
import { CalendarButtons } from '@/features/shelf/CalendarButtons';
import { librosParaMostrar } from '@/lib/libroFilters';

interface MessageRendererProps {
  payload: AgentResponse;
  /** Callback para cuando el usuario hace clic en una acción de BookCard */
  onQuickAction?: (message: string) => void;
  userLocation?: { lat: number; lng: number } | null;
  onLocationShared?: (loc: { lat: number; lng: number }) => void;
}

/**
 * Renderiza el mensaje del asistente con componentes visuales especializados.
 */
export const MessageRenderer: React.FC<MessageRendererProps> = ({
  payload,
  onQuickAction,
  userLocation,
  onLocationShared,
}) => {
  const sedesForCards = payload.sedes_mapa.filter((s) => s.nombre);
  const showSedesCards = sedesForCards.length > 0;
  const introText = sedeIntroText(payload.respuesta, showSedesCards);
  const sedeHighlight = payload.entidades?.sede ?? null;
  const librosVisibles = librosParaMostrar(payload);

  return (
    <div className="space-y-4">
      {/* Texto principal del agente */}
      <div className="agent-text">
        <FormattedText text={introText} />
      </div>

      {showSedesCards && (
        <SedesPanel sedes={sedesForCards} highlightNombre={sedeHighlight} />
      )}

      {/* Carrusel de libros (portrait, desplazamiento horizontal) */}
      {librosVisibles.length > 0 && (
        <div className="mt-3">
          <p className="text-2xs font-mono text-ink-muted uppercase tracking-wider mb-2">
            {payload.intent === 'recomendacion'
              ? 'Sugerencias para ti'
              : `${librosVisibles.length} libro${librosVisibles.length > 1 ? 's' : ''} en el catálogo`}
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 snap-x snap-mandatory">
            {librosVisibles.map((libro, i) => (
              <motion.div
                key={libro.id}
                className="snap-start flex-shrink-0"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.09 }}
              >
                <BookCard
                  libro={libro}
                  posicion={i + 1}
                  onCheckAvailability={(l) =>
                    onQuickAction?.(`¿Dónde está disponible ${l.titulo}?`)
                  }
                  onReserve={(l) =>
                    onQuickAction?.(`Quiero reservar ${l.titulo}`)
                  }
                  onSimilar={(l) =>
                    onQuickAction?.(`Libros parecidos a ${l.titulo}`)
                  }
                />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Disponibilidad por sede */}
      {payload.resultados.length > 0 && (
        <DisponibilidadTable
          resultados={payload.resultados}
          libroTitulo={
            payload.libros[0]?.titulo ??
            (payload.libro_id ? `Libro #${payload.libro_id}` : '')
          }
        />
      )}

      <ChatSedesMap
        payload={payload}
        userLocation={userLocation}
        onLocationShared={onLocationShared}
      />

      {payload.intent === 'reglamento' && (
        <ReglamentoPanel
          temaActivo={payload.reglamento_tema}
          fuentes={payload.fuentes}
          seccionesIniciales={payload.reglamento_secciones ?? []}
        />
      )}

      {/* Tarjeta de reserva pendiente (HITL) */}
      {payload.accion_pendiente && (
        <ReservationCard accion={payload.accion_pendiente} />
      )}

      {/* Recomendaciones */}
      {payload.recomendaciones.length > 0 && (
        <RecomendacionesCarousel
          recomendaciones={payload.recomendaciones}
          onSelect={(libro) => onQuickAction?.(`Cuéntame más sobre ${libro.titulo}`)}
        />
      )}
    </div>
  );
};

const MAP_INTENTS = new Set(['sede_cercana', 'disponibilidad']);

/** Mapa de sedes: datos del agente o fallback al catálogo de sedes del API */
const ChatSedesMap: React.FC<{
  payload: AgentResponse;
  userLocation?: { lat: number; lng: number } | null;
  onLocationShared?: (loc: { lat: number; lng: number }) => void;
}> = ({ payload, userLocation, onLocationShared }) => {
  const fromAgent = payload.sedes_mapa.length > 0;
  const wantsMap =
    fromAgent ||
    MAP_INTENTS.has(payload.intent) ||
    payload.resultados.length > 0;

  const { data: sedesApi } = useQuery({
    queryKey: ['sedes', 'map-fallback'],
    queryFn: listSedes,
    enabled: wantsMap && !fromAgent,
    staleTime: 5 * 60 * 1000,
  });

  const sedes: SedeMapaItem[] = fromAgent
    ? payload.sedes_mapa
    : (sedesApi ?? [])
        .filter((s) => s.lat && s.lng)
        .map((s) => ({
          ...s,
          tiene_disponible: true,
        }));

  if (!wantsMap || sedes.length === 0) return null;

  return (
    <LibraryMap
      sedes={sedes}
      userLocation={userLocation}
      onLocationShared={onLocationShared}
      height="380px"
    />
  );
};

// ── Subcomponentes ────────────────────────────────────────────────────────────

/** Negritas/cursivas + párrafos separados (doble salto de línea) para respirar el texto */
const FormattedText: React.FC<{ text: string }> = ({ text }) => {
  const normalized = text.trim().replace(/\r\n/g, '\n');
  const paragraphs = normalized.split(/\n{2,}/).filter((p) => p.trim());

  if (paragraphs.length === 0) {
    return null;
  }

  return (
    <>
      {paragraphs.map((block, pi) => (
        <p key={pi}>
          {block.split('\n').map((line, li) => (
            <React.Fragment key={li}>
              {li > 0 && <br />}
              <InlineFormatted line={line.trim()} />
            </React.Fragment>
          ))}
        </p>
      ))}
    </>
  );
};

const InlineFormatted: React.FC<{ line: string }> = ({ line }) => {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
};

/** Tabla de disponibilidad por sede */
const DisponibilidadTable: React.FC<{
  resultados: AgentResponse['resultados'];
  libroTitulo: string;
}> = ({ resultados, libroTitulo }) => (
  <div className="border border-ink-light/20 rounded-xl overflow-hidden">
    <div className="bg-paper-dark px-3 py-2 border-b border-ink-light/10">
      <p className="text-xs font-mono text-ink-muted uppercase tracking-wider">
        Disponibilidad {libroTitulo && `· ${libroTitulo}`}
      </p>
    </div>
    <div className="divide-y divide-ink-light/10">
      {resultados.map((item, i) => (
        <div key={i} className="flex items-center justify-between px-3 py-2.5">
          <span className="text-sm text-ink">{item.sede}</span>
          <div className="flex items-center gap-2">
            <span className={cn('status-stamp', item.estado)}>
              {item.estado === 'disponible' ? '✓ Disponible' : '× Prestado'}
            </span>
            {item.estado === 'prestado' && item.fecha_devolucion && (
              <span className="text-2xs text-ink-muted font-mono">
                Vuelve {formatDate(item.fecha_devolucion)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** Tarjeta de reserva con confirmación humana (HITL) */
const ReservationCard: React.FC<{
  accion: NonNullable<AgentResponse['accion_pendiente']>;
}> = ({ accion }) => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'pending' | 'confirmed' | 'cancelled' | 'failed'>('pending');
  const [result, setResult] = useState<ReservationResponse | null>(null);

  const confirmMutation = useMutation({
    mutationFn: () => confirmReservation(accion.pending_id),
    onSuccess: (data) => {
      setResult(data);
      setStatus(data.status === 'confirmada' ? 'confirmed' : 'failed');
      // Mi Estantería y Pasaporte deben reflejar la nueva reserva
      queryClient.invalidateQueries({ queryKey: ['shelf'] });
      queryClient.invalidateQueries({ queryKey: ['passport'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelReservation(accion.pending_id),
    onSuccess: () => setStatus('cancelled'),
  });

  if (status === 'confirmed' && result) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-verde/10 border border-verde/30 rounded-xl p-4 space-y-3"
      >
        <p className="text-sm text-verde font-medium">
          ✓ Reserva confirmada — recoge <em className="font-serif">{accion.libro_titulo}</em> en{' '}
          {accion.sede_nombre}
        </p>
        {result.fecha_limite_recogida && (
          <>
            <p className="text-xs text-ink-muted">
              Tienes hasta el <strong>{formatDate(result.fecha_limite_recogida)}</strong> para
              recogerlo. Sigue su estado en <strong>Mi Estantería</strong>.
            </p>
            <div>
              <p className="text-2xs font-mono text-ink-muted uppercase tracking-wider mb-1.5">
                Recordatorio en tu calendario
              </p>
              <CalendarButtons
                reminder={pickupReminder(
                  accion.libro_titulo,
                  accion.sede_nombre,
                  result.sede_direccion,
                  result.fecha_limite_recogida,
                )}
                filename={`recoger-${accion.libro_titulo.slice(0, 30)}`}
              />
            </div>
          </>
        )}
      </motion.div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="bg-paper-dark border border-ink-light/20 rounded-xl p-3">
        <p className="text-sm text-ink-muted">
          {result?.mensaje ?? 'No se pudo confirmar la reserva.'}
        </p>
      </div>
    );
  }

  if (status === 'cancelled') {
    return (
      <div className="bg-paper-dark border border-ink-light/20 rounded-xl p-3">
        <p className="text-sm text-ink-muted">Reserva cancelada.</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="border border-terracota/30 bg-terracota/5 rounded-xl p-4"
    >
      <p className="text-xs font-mono text-terracota uppercase tracking-wider mb-2">
        Confirmar reserva
      </p>
      <p className="text-sm text-ink mb-1">
        <strong className="font-semibold">{accion.libro_titulo}</strong>
      </p>
      <p className="text-xs text-ink-muted mb-3">
        en {accion.sede_nombre} · lo guardamos {accion.dias_recogida ?? 3} días para ti
      </p>

      <div className="flex gap-2">
        <button
          onClick={() => confirmMutation.mutate()}
          disabled={confirmMutation.isPending}
          className={cn(
            'flex-1 py-2 text-xs font-medium rounded-lg transition-colors',
            'bg-verde text-paper hover:bg-verde-dark disabled:opacity-50',
          )}
        >
          {confirmMutation.isPending ? 'Confirmando...' : '✓ Confirmar reserva'}
        </button>
        <button
          onClick={() => cancelMutation.mutate()}
          disabled={cancelMutation.isPending}
          className={cn(
            'px-4 py-2 text-xs font-medium rounded-lg transition-colors',
            'border border-ink-light/30 text-ink-soft hover:bg-paper-dark',
          )}
        >
          Cancelar
        </button>
      </div>

      {confirmMutation.isError && (
        <p className="text-2xs text-terracota mt-2">
          No se pudo confirmar. Intenta de nuevo en un momento.
        </p>
      )}

      <p className="text-2xs text-ink-muted/60 mt-2 font-mono">
        Esta propuesta vence en 10 minutos
      </p>
    </motion.div>
  );
};

/** Carrusel de recomendaciones */
const RecomendacionesCarousel: React.FC<{
  recomendaciones: AgentResponse['recomendaciones'];
  onSelect: (libro: LibroResultado) => void;
}> = ({ recomendaciones, onSelect }) => (
  <div>
    <p className="text-xs font-mono text-ink-muted uppercase tracking-wider mb-2">
      Te puede interesar
    </p>
    <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
      {recomendaciones.map((rec, i) => (
        <motion.button
          key={rec.libro.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1 }}
          onClick={() => onSelect(rec.libro)}
          className={cn(
            'flex-shrink-0 snap-start w-36 text-left',
            'bg-white dark:bg-paper-dark border border-ink-light/20 rounded-lg p-2.5',
            'hover:border-terracota/30 hover:shadow-sm transition-all',
          )}
        >
          <div className="w-full h-1 rounded-full mb-2" style={{ backgroundColor: '#B5562F' }} />
          <p className="text-xs font-display font-medium text-ink line-clamp-2 leading-tight mb-1">
            {rec.libro.titulo}
          </p>
          <p className="text-2xs text-ink-muted italic line-clamp-1">{rec.libro.autor}</p>
          <p className="text-2xs text-ink-muted/70 mt-1 line-clamp-2 leading-tight">{rec.razon}</p>
        </motion.button>
      ))}
    </div>
  </div>
);
