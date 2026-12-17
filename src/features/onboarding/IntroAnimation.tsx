/**
 * Pantalla de bienvenida: libro animado + título + frases que rotan
 * como un salvapantallas para amantes de los libros.
 *
 * - No avanza sola: el usuario toca o presiona una tecla para continuar.
 * - Las frases cambian cada pocos segundos (orden aleatorio).
 * - Respeta prefers-reduced-motion (sin animaciones, frases estáticas).
 */

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Frase {
  texto: string;
  autor?: string;
}

const FRASES: Frase[] = [
  { texto: 'Un libro abierto es un cerebro que habla.', autor: 'Victor Hugo' },
  { texto: 'La lectura es a la mente lo que el ejercicio al cuerpo.', autor: 'Joseph Addison' },
  { texto: 'No hay mejor barco que un libro para llevarnos lejos.', autor: 'Emily Dickinson' },
  { texto: 'Un lector vive mil vidas antes de morir. Quien nunca lee, vive solo una.', autor: 'George R. R. Martin' },
  { texto: 'Siempre imaginé que el paraíso sería algún tipo de biblioteca.', autor: 'Jorge Luis Borges' },
  { texto: 'Los libros son espejos: solo ves en ellos lo que ya llevas dentro.', autor: 'Carlos Ruiz Zafón' },
  { texto: 'Leer es soñar de la mano de otro.', autor: 'Fernando Pessoa' },
  { texto: 'Lo que hace que un libro sea bueno es que te deje con ganas de otro.' },
  { texto: 'Una habitación sin libros es como un cuerpo sin alma.', autor: 'Cicerón' },
  { texto: 'Hoy un lector, mañana un líder.', autor: 'Margaret Fuller' },
  { texto: 'La vida es muy corta y hay demasiados libros por leer.' },
  { texto: 'Un libro es un sueño que sostienes entre tus manos.', autor: 'Neil Gaiman' },
  { texto: 'El que lee mucho y anda mucho, ve mucho y sabe mucho.', autor: 'Miguel de Cervantes' },
  { texto: 'Cada libro nuevo es una puerta que aún no has abierto. 🚪📖' },
  { texto: 'Pasar la página también es avanzar. 📖' },
  { texto: 'Un buen café, un buen libro y nada más. ☕' },
  { texto: 'Te prometo que solo leo un capítulo más… (son las 3 a. m.).' },
  { texto: 'Tu lista de pendientes crece más rápido que tu tiempo para leer. Y está bien. 📚' },
];

/** Segundos que permanece cada frase en pantalla */
const INTERVALO_MS = 6000;

interface IntroAnimationProps {
  /** Callback cuando el usuario decide continuar */
  onComplete: () => void;
}

function barajar<T>(items: T[]): T[] {
  const copia = [...items];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export const IntroAnimation: React.FC<IntroAnimationProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'book' | 'text' | 'done'>('book');
  const [indice, setIndice] = useState(0);
  const frases = useMemo(() => barajar(FRASES), []);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Libro → luego aparece el texto (el usuario debe tocar para avanzar)
  useEffect(() => {
    if (prefersReduced) {
      setPhase('text');
      return;
    }
    const t = setTimeout(() => setPhase('text'), 800);
    return () => clearTimeout(t);
  }, [prefersReduced]);

  // Rotación de frases tipo salvapantallas
  useEffect(() => {
    if (phase !== 'text' || prefersReduced) return;
    const id = setInterval(() => setIndice((i) => (i + 1) % frases.length), INTERVALO_MS);
    return () => clearInterval(id);
  }, [phase, prefersReduced, frases.length]);

  useEffect(() => {
    const skip = () => { if (phase === 'text') onComplete(); };
    document.addEventListener('keydown', skip);
    return () => document.removeEventListener('keydown', skip);
  }, [onComplete, phase]);

  const frase = frases[indice];

  return (
    <AnimatePresence>
      {(phase === 'book' || phase === 'text') && (
        <motion.div
          className="fixed inset-0 z-[100] bg-paper flex flex-col items-center justify-center cursor-pointer overflow-hidden px-6"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
          onClick={() => { if (phase === 'text') onComplete(); }}
          role="presentation"
          aria-label="Pantalla de bienvenida. Haz clic para continuar."
        >
          {/* Libro animado */}
          <motion.div
            className="relative w-24 sm:w-32 md:w-40"
            initial={{ rotateY: -90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
            style={{ perspective: 1000 }}
          >
            <BookSVG />
          </motion.div>

          {/* Título + frases */}
          <AnimatePresence>
            {phase === 'text' && (
              <motion.div
                className="text-center mt-8 md:mt-10 w-full max-w-3xl"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-ink font-light tracking-tight leading-none">
                  Biblio
                </h1>
                <p className="font-display text-xl sm:text-2xl md:text-3xl text-terracota italic mt-2">
                  Tu biblioteca inteligente
                </p>

                {/* Frase rotatoria (altura fija para que nada salte) */}
                <div
                  className="mt-8 md:mt-12 min-h-[9rem] sm:min-h-[8rem] md:min-h-[9rem] flex items-start justify-center"
                  aria-live="polite"
                >
                  <AnimatePresence mode="wait">
                    <motion.blockquote
                      key={indice}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.6 }}
                      className="max-w-2xl"
                    >
                      <p className="font-serif italic text-xl sm:text-2xl md:text-3xl text-ink-soft leading-snug">
                        “{frase.texto}”
                      </p>
                      {frase.autor && (
                        <footer className="mt-3 text-sm sm:text-base md:text-lg text-ink-muted font-display">
                          — {frase.autor}
                        </footer>
                      )}
                    </motion.blockquote>
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Indicador */}
          <motion.p
            className="absolute bottom-6 md:bottom-8 text-sm md:text-base text-ink-muted/70 font-mono tracking-wider"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === 'text' ? 1 : 0 }}
            transition={{ duration: 0.4 }}
          >
            Toca para continuar →
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** Libro SVG (escala con el contenedor) */
const BookSVG: React.FC = () => (
  <svg
    viewBox="0 0 120 140"
    className="w-full h-auto"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect x="20" y="10" width="80" height="120" rx="4" fill="#8C3F1F" />
    <rect x="24" y="14" width="72" height="112" rx="2" fill="#F3EEE4" />
    {[30, 40, 50, 60, 70, 80, 90, 100].map((y) => (
      <rect key={y} x="34" y={y} width={y % 20 === 10 ? 44 : 52} height="2.5" rx="1" fill="#9A9490" opacity="0.5" />
    ))}
    <rect x="16" y="10" width="12" height="120" rx="3" fill="#B5562F" />
    <rect x="16" y="10" width="4" height="120" rx="2" fill="#C97550" opacity="0.5" />
    <rect x="34" y="22" width="48" height="6" rx="2" fill="#B5562F" opacity="0.6" />
  </svg>
);
