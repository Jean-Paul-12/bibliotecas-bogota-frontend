/**
 * Test lector "¿Qué leo hoy?"
 *
 * 3 tarjetas animadas que preguntan:
 * 1. Estado de ánimo
 * 2. Tiempo disponible para leer
 * 3. Tema que llama la atención
 *
 * Las respuestas se envían al agente como mensaje estructurado
 * que activa la intención de recomendación.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface QuizOption {
  value: string;
  label: string;
  emoji: string;
}

interface QuizStep {
  pregunta: string;
  opciones: QuizOption[];
}

const STEPS: QuizStep[] = [
  {
    pregunta: '¿Cómo estás hoy?',
    opciones: [
      { value: 'aventura', label: 'Con ganas de aventura', emoji: '🗺️' },
      { value: 'reflexivo', label: 'Reflexivo y tranquilo', emoji: '🌿' },
      { value: 'emocionado', label: 'Lleno de energía', emoji: '⚡' },
      { value: 'nostalgico', label: 'Un poco nostálgico', emoji: '🌧️' },
    ],
  },
  {
    pregunta: '¿Cuánto tiempo tienes?',
    opciones: [
      { value: 'poco', label: 'Menos de 2 horas', emoji: '⏱️' },
      { value: 'medio', label: 'Una tarde entera', emoji: '☀️' },
      { value: 'mucho', label: 'Varios días', emoji: '📅' },
      { value: 'sin_prisa', label: 'Sin prisa', emoji: '🕰️' },
    ],
  },
  {
    pregunta: '¿Qué te llama la atención?',
    opciones: [
      { value: 'colombia', label: 'Colombia y América Latina', emoji: '🌎' },
      { value: 'ciencia', label: 'Ciencia y tecnología', emoji: '🔭' },
      { value: 'historias', label: 'Historias humanas', emoji: '👥' },
      { value: 'fantasia', label: 'Mundos imaginarios', emoji: '🌌' },
    ],
  },
];

const TIME_TO_PAGES: Record<string, number> = {
  poco: 150,
  medio: 350,
  mucho: 9999,
  sin_prisa: 9999,
};

interface QuizPageProps {
  onComplete?: (message: string) => void;
}

/** Test lector de 3 tarjetas con resultado como mensaje al agente. */
export const QuizPage: React.FC<QuizPageProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const navigate = useNavigate();

  const step = STEPS[currentStep];

  const handleSelect = (value: string) => {
    const newAnswers = [...answers, value];

    if (currentStep < STEPS.length - 1) {
      setAnswers(newAnswers);
      setCurrentStep((s) => s + 1);
    } else {
      // Construir mensaje para el agente
      const [animo, tiempo, tema] = newAnswers;
      const maxPages = TIME_TO_PAGES[tiempo] ?? 9999;
      const message =
        maxPages < 300
          ? `Recomiéndame una novela corta (menos de ${maxPages} páginas) sobre ${tema}, estoy de ánimo ${animo}`
          : `Recomiéndame algo sobre ${tema} para alguien que se siente ${animo}`;

      if (onComplete) {
        onComplete(message);
      } else {
        navigate('/chat', { state: { initialMessage: message } });
      }
    }
  };

  const progress = ((currentStep) / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between text-xs font-mono text-ink-muted mb-2">
            <span>¿Qué leo hoy?</span>
            <span>{currentStep + 1} / {STEPS.length}</span>
          </div>
          <div className="h-1 bg-ink-light/20 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-terracota rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Pregunta */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
          >
            <h2 className="font-display text-2xl text-ink mb-6 text-center">
              {step.pregunta}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              {step.opciones.map((opcion) => (
                <motion.button
                  key={opcion.value}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelect(opcion.value)}
                  className={cn(
                    'flex flex-col items-center gap-2 p-4',
                    'bg-white dark:bg-paper-dark border border-ink-light/20 rounded-xl',
                    'hover:border-terracota/30 hover:bg-terracota/5',
                    'transition-all duration-150 cursor-pointer',
                  )}
                >
                  <span className="text-2xl">{opcion.emoji}</span>
                  <span className="text-xs text-ink-soft text-center leading-tight font-medium">
                    {opcion.label}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
