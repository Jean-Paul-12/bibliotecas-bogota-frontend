/**
 * Panel del Pasaporte Lector.
 *
 * Muestra las insignias obtenidas (con sello animado) y las pendientes.
 * Las insignias se otorgan en el backend por reglas deterministas,
 * no por decisiones del LLM.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { getPassport } from '@/lib/api';
import { BadgeItem, PassportResponse } from '@/lib/types';
import { cn } from '@/lib/utils';

interface PassportPanelProps {
  onClose: () => void;
}

const BADGE_ICONS: Record<string, string> = {
  bookmark: '🔖',
  compass: '🧭',
  globe: '🌎',
  star: '⭐',
};

/** Panel del pasaporte lector con insignias y sedes visitadas. */
export const PassportPanel: React.FC<PassportPanelProps> = ({ onClose }) => {
  const { data: passport, isLoading } = useQuery<PassportResponse>({
    queryKey: ['passport'],
    queryFn: getPassport,
  });

  const obtained = passport?.badges.filter((b) => b.obtenida_at) ?? [];
  const pending = passport?.badges.filter((b) => !b.obtenida_at) ?? [];

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={cn(
        'fixed right-0 top-0 h-dvh w-[88vw] max-w-sm bg-paper border-l border-ink-light/20',
        'z-30 flex flex-col overflow-hidden shadow-xl',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-ink-light/10">
        <div>
          <p className="text-2xs font-mono text-terracota uppercase tracking-widest">Logros</p>
          <h2 className="font-display text-lg text-ink">Pasaporte Lector</h2>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-paper-dark transition-colors"
          aria-label="Cerrar pasaporte"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M11 3L3 11M3 3l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {isLoading ? (
          <div className="animate-pulse space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-ink-light/10 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            {/* Contador */}
            <div className="text-center py-2">
              <p className="font-display text-3xl text-ink">{passport?.total_reservas ?? 0}</p>
              <p className="text-xs text-ink-muted font-mono">reservas confirmadas</p>
            </div>

            {/* Insignias obtenidas */}
            {obtained.length > 0 && (
              <section>
                <p className="text-xs font-mono text-ink-muted uppercase tracking-wider mb-2">
                  Obtenidas
                </p>
                <div className="space-y-2">
                  {obtained.map((badge, i) => (
                    <BadgeCard key={badge.badge_id} badge={badge} earned index={i} />
                  ))}
                </div>
              </section>
            )}

            {/* Insignias pendientes */}
            {pending.length > 0 && (
              <section>
                <p className="text-xs font-mono text-ink-muted uppercase tracking-wider mb-2">
                  Por obtener
                </p>
                <div className="space-y-2">
                  {pending.map((badge) => (
                    <BadgeCard key={badge.badge_id} badge={badge} earned={false} />
                  ))}
                </div>
              </section>
            )}

            {/* Sedes visitadas */}
            {(passport?.sedes_visitadas.length ?? 0) > 0 && (
              <section>
                <p className="text-xs font-mono text-ink-muted uppercase tracking-wider mb-2">
                  Sedes visitadas ({passport?.sedes_visitadas.length} / 6)
                </p>
                <div className="flex gap-1.5 flex-wrap">
                  {passport?.sedes_visitadas.map((id) => (
                    <span
                      key={id}
                      className="text-xs font-mono px-2 py-1 bg-verde/10 text-verde border border-verde/20 rounded"
                    >
                      Sede {id}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </motion.aside>
  );
};

const BadgeCard: React.FC<{ badge: BadgeItem; earned: boolean; index?: number }> = ({
  badge,
  earned,
  index = 0,
}) => (
  <motion.div
    initial={earned ? { scale: 0, opacity: 0 } : false}
    animate={earned ? { scale: 1, opacity: 1 } : {}}
    transition={{ delay: index * 0.1, type: 'spring', stiffness: 300 }}
    className={cn(
      'flex items-center gap-3 p-3 rounded-xl border',
      earned
        ? 'bg-terracota/5 border-terracota/20'
        : 'bg-ink-light/5 border-ink-light/15 opacity-60',
    )}
  >
    <div
      className={cn(
        'w-10 h-10 flex items-center justify-center rounded-full text-xl flex-shrink-0',
        earned ? 'bg-terracota/15' : 'bg-ink-light/10',
      )}
    >
      {earned ? (BADGE_ICONS[badge.icono] ?? '🏅') : '·'}
    </div>
    <div className="min-w-0">
      <p className="text-sm font-medium text-ink truncate">{badge.nombre}</p>
      <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">{badge.descripcion}</p>
    </div>
    {earned && (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 text-terracota">
        <circle cx="7" cy="7" r="6" fill="currentColor" opacity="0.15" />
        <path d="M4 7l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )}
  </motion.div>
);
