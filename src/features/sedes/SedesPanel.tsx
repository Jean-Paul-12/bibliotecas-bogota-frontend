/**
 * Fichas de sedes: dirección y horarios legibles (no todo en una línea).
 */

import React from 'react';
import { SedeMapaItem } from '@/lib/types';
import { cn } from '@/lib/utils';

function splitHorario(horario: string): string[] {
  if (!horario?.trim()) return [];
  return horario
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean);
}

function googleMapsUrl(sede: SedeMapaItem): string {
  const q = encodeURIComponent(`${sede.nombre} ${sede.direccion}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

interface SedesPanelProps {
  sedes: SedeMapaItem[];
  /** Resalta una sede por nombre (consulta concreta) */
  highlightNombre?: string | null;
}

export const SedesPanel: React.FC<SedesPanelProps> = ({ sedes, highlightNombre }) => {
  if (sedes.length === 0) return null;

  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const highlightNorm = highlightNombre ? norm(highlightNombre) : null;

  const ordered = [...sedes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <div className="space-y-2">
      <p className="text-2xs font-mono text-ink-muted uppercase tracking-wider">
        {sedes.length === 1 ? 'Sede' : `${sedes.length} sedes`} · Red de Bibliotecas
      </p>
      <div
        className={cn(
          'grid gap-3',
          sedes.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2',
        )}
      >
        {ordered.map((sede) => {
          const isHighlight =
            highlightNorm &&
            (norm(sede.nombre).includes(highlightNorm) ||
              highlightNorm.includes(norm(sede.nombre.replace(/^sede\s+/i, ''))));
          const horarios = splitHorario(sede.horario);

          return (
            <article
              key={sede.id}
              className={cn(
                'rounded-xl border bg-paper p-4 shadow-sm transition-colors',
                isHighlight
                  ? 'border-terracota/40 bg-terracota/5 ring-1 ring-terracota/20'
                  : 'border-ink-light/20',
              )}
            >
              <h3 className="font-display text-base font-semibold text-ink m-0 leading-snug">
                {sede.nombre}
              </h3>

              {sede.direccion && (
                <p className="mt-2 text-sm text-ink-soft flex gap-2 items-start m-0">
                  <span className="shrink-0 opacity-70" aria-hidden>
                    📍
                  </span>
                  <span>{sede.direccion}</span>
                </p>
              )}

              {horarios.length > 0 && (
                <div className="mt-3">
                  <p className="text-2xs font-mono text-ink-muted uppercase tracking-wider mb-1.5">
                    Horarios
                  </p>
                  <ul className="space-y-1 m-0 p-0 list-none">
                    {horarios.map((franja, i) => (
                      <li
                        key={i}
                        className="text-xs text-ink-soft flex gap-2 items-start"
                      >
                        <span className="shrink-0 opacity-70" aria-hidden>
                          🕐
                        </span>
                        <span>{franja}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sede.distancia_km != null && (
                <p className="mt-2 text-xs text-verde font-medium m-0">
                  A unos {sede.distancia_km.toFixed(1)} km de ti
                </p>
              )}

              <a
                href={googleMapsUrl(sede)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex mt-3 text-xs font-medium text-terracota hover:text-terracota-dark underline-offset-2 hover:underline"
              >
                Abrir en Google Maps →
              </a>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/** Quita del texto del agente listados en línea cuando la UI muestra fichas. */
export function sedeIntroText(text: string, hasSedesCards: boolean): string {
  if (!hasSedesCards || !text.trim()) return text;

  let t = text.trim();

  if (/Sede\s+[\wáéíóúñ\s]+—/i.test(t) && t.length < 280) {
    return 'Te dejo los datos de la sede en las fichas de abajo. También puedes usar el mapa para llegar.';
  }

  const lines = t.split(/\n+/);
  const kept = lines.filter((line) => {
    const l = line.trim();
    if (/^[•\-]\s*\*\*Sede/i.test(l)) return false;
    if (/^\*\*Sede .+\*\*\s*—/.test(l)) return false;
    if (/Horario:\s*Lun/i.test(l) && l.length > 80) return false;
    return true;
  });

  const joined = kept.join('\n\n').trim();
  if (joined.length < 20 && hasSedesCards) {
    return 'Estas son las sedes oficiales de nuestra red. Revisa dirección y horarios en cada ficha.';
  }
  return joined || text;
}