/**
 * Ficha de catálogo bibliográfico — diseño portrait.
 *
 * Escritorio (mouse): hover voltea, al salir vuelve al frente.
 * Táctil o reduced-motion: toque para voltear.
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LibroResultado } from '@/lib/types';
import { getGeneroColor } from '@/lib/utils';

interface BookCardProps {
  libro: LibroResultado;
  posicion?: number;
  onCheckAvailability?: (libro: LibroResultado) => void;
  onReserve?: (libro: LibroResultado) => void;
  onSimilar?: (libro: LibroResultado) => void;
}

/** El giro dura 0.45 s: la cara cambia de visibilidad a la mitad (0.225 s). */
const FACE_VISIBILITY_TRANSITION = 'visibility 0s linear 0.225s';

export const BookCard: React.FC<BookCardProps> = ({
  libro,
  posicion,
  onCheckAvailability,
  onReserve,
  onSimilar,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [hoverFlip, setHoverFlip] = useState(true);
  const color = getGeneroColor(libro.genero);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // hover + pointer fino = escritorio con ratón (evita falsos positivos de "hover: none" en Windows)
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    setHoverFlip(finePointer && !prefersReduced);
  }, []);

  const flipped = hoverFlip ? isHovered : isFlipped;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!hoverFlip && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      setIsFlipped((p) => !p);
    }
  };

  return (
    <motion.article
      className="relative w-44 h-60 flex-shrink-0 select-none"
      style={{ perspective: 900 }}
      onMouseEnter={() => hoverFlip && setIsHovered(true)}
      onMouseLeave={() => hoverFlip && setIsHovered(false)}
      onClick={() => !hoverFlip && setIsFlipped((p) => !p)}
      onKeyDown={handleKeyDown}
      tabIndex={hoverFlip ? -1 : 0}
      aria-label={`Ficha: ${libro.titulo}`}
    >
      <motion.div
        className="relative w-full h-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* ── Frente ─────────────────────────────────────────────────── */}
        <div
          className="book-card absolute inset-0 flex flex-col overflow-hidden rounded-lg"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg) translateZ(0)',
            pointerEvents: flipped ? 'none' : 'auto',
            // Safari iOS ignora backface-visibility con hijos posicionados:
            // se oculta explícitamente a mitad del giro (evita texto espejado).
            visibility: flipped ? 'hidden' : 'visible',
            transition: FACE_VISIBILITY_TRANSITION,
          }}
        >
          <BookCover titulo={libro.titulo} autor={libro.autor} color={color} />

          <div className="px-2.5 py-2 border-t border-ink-light/20 bg-paper">
            <div className="flex items-center justify-between gap-1">
              <span className="text-2xs font-mono text-terracota font-medium truncate">
                {posicion !== undefined ? `#${posicion} · ` : ''}{libro.genero}
              </span>
              <span className="text-2xs font-mono text-ink-muted flex-shrink-0">{libro.anio}</span>
            </div>
            <p className="text-xs font-display font-semibold text-ink leading-tight line-clamp-1 mt-0.5">
              {libro.titulo}
            </p>
            <p className="text-2xs font-serif italic text-ink-muted line-clamp-1 mt-0.5">{libro.autor}</p>
          </div>

          {hoverFlip && (
            <div className="absolute bottom-1.5 right-2 text-2xs text-ink-light/70 font-mono pointer-events-none">
              ↩ pasa el cursor
            </div>
          )}
        </div>

        {/* ── Reverso ────────────────────────────────────────────────── */}
        <div
          className="book-card absolute inset-0 flex flex-col rounded-lg overflow-hidden"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(0)',
            backgroundColor: `color-mix(in srgb, ${color} 8%, rgb(var(--paper)))`,
            pointerEvents: flipped ? 'auto' : 'none',
            visibility: flipped ? 'visible' : 'hidden',
            transition: FACE_VISIBILITY_TRANSITION,
          }}
        >
          <div className="h-1 w-full flex-shrink-0" style={{ backgroundColor: color }} />

          <div className="flex flex-col flex-1 min-h-0 p-3 pt-2">
            <p
              className="text-2xs font-mono uppercase tracking-wider mb-1 flex-shrink-0"
              style={{ color }}
            >
              Sinopsis
            </p>

            <p className="text-xs text-ink-soft leading-snug font-serif flex-1 min-h-0 overflow-y-auto pr-0.5">
              {libro.sinopsis || 'Sin sinopsis disponible.'}
            </p>

            <div className="flex flex-col gap-1.5 flex-shrink-0 pt-2 mt-1 border-t border-ink-light/15">
              {onCheckAvailability && (
                <ActionButton
                  onClick={(e) => {
                    e.stopPropagation();
                    onCheckAvailability(libro);
                  }}
                  label="📍 Disponibilidad"
                  color={color}
                />
              )}
              {onReserve && (
                <ActionButton
                  onClick={(e) => {
                    e.stopPropagation();
                    onReserve(libro);
                  }}
                  label="📋 Reservar"
                  color={color}
                />
              )}
              {onSimilar && (
                <ActionButton
                  onClick={(e) => {
                    e.stopPropagation();
                    onSimilar(libro);
                  }}
                  label="🔍 Parecidos"
                  color={color}
                />
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.article>
  );
};

const BookCover: React.FC<{ titulo: string; autor: string; color: string }> = ({
  titulo,
  autor,
  color,
}) => {
  const letter = titulo.trim().charAt(0).toUpperCase();
  const words = titulo.split(' ').slice(0, 3);

  return (
    <div
      className="flex-1 relative overflow-hidden flex flex-col min-h-0"
      style={{ background: `linear-gradient(160deg, ${color}28 0%, ${color}10 100%)` }}
    >
      <div className="h-2 w-full flex-shrink-0" style={{ backgroundColor: color }} />
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ opacity: 0.1 }}
      >
        <span className="font-display font-bold leading-none" style={{ fontSize: '7rem', color }}>
          {letter}
        </span>
      </div>
      <div className="relative z-10 mt-auto px-2.5 pb-2.5">
        <p className="font-display font-bold text-xs leading-tight line-clamp-3" style={{ color }}>
          {words.join(' ')}{titulo.split(' ').length > 3 ? '…' : ''}
        </p>
        <p className="text-2xs font-serif italic mt-1 line-clamp-1" style={{ color, opacity: 0.75 }}>
          {autor.split(' ')[0]} {autor.split(' ').slice(-1)[0]}
        </p>
      </div>
    </div>
  );
};

interface ActionButtonProps {
  onClick: (e: React.MouseEvent) => void;
  label: string;
  color: string;
}

const ActionButton: React.FC<ActionButtonProps> = ({ onClick, label, color }) => (
  <button
    type="button"
    onClick={onClick}
    onMouseDown={(e) => e.stopPropagation()}
    className="relative z-10 w-full text-left text-2xs px-2 py-1.5 rounded font-medium transition-opacity hover:opacity-80 cursor-pointer"
    style={{
      backgroundColor: `${color}18`,
      color,
      border: `1px solid ${color}30`,
    }}
  >
    {label}
  </button>
);