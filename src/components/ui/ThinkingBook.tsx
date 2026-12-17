/**
 * Indicador de "Biblio está buscando": un libro abierto que pasa hojas
 * con mensajes que cambian, como un bibliotecario revisando estantes.
 *
 * Respeta prefers-reduced-motion (libro quieto, solo cambia el texto).
 */
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const MENSAJES = [
  'Biblio está hojeando el catálogo…',
  'Revisando las estanterías…',
  'Buscando en las sedes…',
  'Consultando las fichas…',
  'Ya casi encuentro algo bueno…',
  'Sacando un libro del estante…',
];

const PAGINAS = [0, 1, 2, 3];
const CICLO = 1.5; // segundos por hoja

export const ThinkingBook: React.FC = () => {
  const [i, setI] = useState(0);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    setI(Math.floor(Math.random() * MENSAJES.length));
    const id = setInterval(() => setI((n) => (n + 1) % MENSAJES.length), 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-center gap-3" role="status" aria-live="polite">
      {/* Libro abierto */}
      <div className="relative w-14 h-10 flex-shrink-0" style={{ perspective: 220 }} aria-hidden="true">
        {/* Tapa */}
        <div className="absolute -inset-x-1 -bottom-1 top-0.5 rounded-[3px] bg-terracota shadow-sm" />

        {/* Página izquierda fija */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1/2 rounded-l-[3px]"
          style={{ background: '#EFE8DA', borderRight: '1px solid rgba(0,0,0,0.12)' }}
        >
          <Lineas />
        </div>

        {/* Página derecha fija */}
        <div
          className="absolute right-0 top-0 bottom-0 w-1/2 rounded-r-[3px]"
          style={{ background: '#F7F2E7' }}
        >
          <Lineas />
        </div>

        {/* Hojas que se pasan (giran desde el lomo hacia la izquierda) */}
        {!prefersReduced &&
          PAGINAS.map((p) => (
            <motion.div
              key={p}
              className="absolute top-0 bottom-0 left-1/2 w-1/2 rounded-r-[3px]"
              style={{
                transformOrigin: 'left center',
                background: 'linear-gradient(90deg, #E4DCCB 0%, #F9F5EA 60%)',
                boxShadow: '0 0 3px rgba(0,0,0,0.18)',
                backfaceVisibility: 'visible',
              }}
              initial={{ rotateY: 0, opacity: 1 }}
              animate={{
                rotateY: [0, -90, -180, -180],
                opacity: [1, 1, 1, 0],
              }}
              transition={{
                duration: CICLO,
                times: [0, 0.4, 0.7, 1],
                ease: 'easeInOut',
                repeat: Infinity,
                delay: p * (CICLO / PAGINAS.length),
              }}
            >
              <Lineas />
            </motion.div>
          ))}

        {/* Lomo */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-black/25" />
      </div>

      {/* Mensaje que cambia */}
      <div className="min-h-[1.25rem] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="text-xs sm:text-sm text-ink-muted italic"
          >
            {MENSAJES[i]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
};

/** Renglones de texto simulados en una página */
const Lineas: React.FC = () => (
  <div className="absolute inset-0 flex flex-col justify-center gap-[3px] px-[5px]">
    <span className="block h-px bg-[#9A9490]/70" />
    <span className="block h-px bg-[#9A9490]/70 w-4/5" />
    <span className="block h-px bg-[#9A9490]/70" />
    <span className="block h-px bg-[#9A9490]/70 w-3/5" />
  </div>
);
