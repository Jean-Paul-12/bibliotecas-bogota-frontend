/**
 * Página de bienvenida y registro.
 *
 * Flujo:
 * 1. IntroAnimation (2.5s, se puede saltar).
 * 2. Modal con RegisterForm.
 * 3. Si is_new=true: tutorial de 3 pasos.
 * 4. Si is_new=false: bienvenida contextual con último libro.
 * 5. Redirige al chat.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { IntroAnimation } from './IntroAnimation';
import { RegisterForm } from './RegisterForm';
import { useSessionStore } from '@/store/sessionStore';
import { cn } from '@/lib/utils';

type OnboardingStep = 'intro' | 'register' | 'welcome';

const TUTORIAL_STEPS = [
  {
    icono: '📖',
    titulo: 'Busca cualquier libro',
    desc: 'Pregunta por título, autor o tema. Por ejemplo: "tienen algo de García Márquez" o "una novela corta sobre el mar".',
    chip: '¿Tienen libros de García Márquez?',
  },
  {
    icono: '📍',
    titulo: 'Consulta disponibilidad',
    desc: 'El asistente te dice en qué sede está disponible y cuándo vuelve si está prestado.',
    chip: '¿El segundo en qué sede está?',
  },
  {
    icono: '📋',
    titulo: 'Conoce el reglamento',
    desc: 'Pregunta sobre días de préstamo, multas, renovaciones y más.',
    chip: '¿Cuántos días me lo puedo llevar?',
  },
];

export const OnboardingPage: React.FC = () => {
  const [step, setStep] = useState<OnboardingStep>('intro');
  const { nombre, ultimoLibro, isNew } = useSessionStore();
  const navigate = useNavigate();

  const handleIntroComplete = () => setStep('register');

  const handleRegisterSuccess = (_isNewUser: boolean) => {
    setStep('welcome');
    // El usuario avanza manualmente con el botón "Ir al chat"
  };

  const goToChat = () => navigate('/chat');

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-4">
      {/* Intro animada */}
      {step === 'intro' && <IntroAnimation onComplete={handleIntroComplete} />}

      {/* Modal de registro */}
      <AnimatePresence>
        {step === 'register' && (
          <motion.div
            className="fixed inset-0 z-40 flex p-4 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {/* Overlay con textura */}
            <div className="absolute inset-0 bg-ink/20" />

            {/* Card de registro */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
              className={cn(
                'relative z-10 bg-paper rounded-2xl shadow-2xl m-auto',
                'border border-ink-light/20 w-full max-w-md',
                'overflow-hidden',
              )}
            >
              {/* Lomo decorativo */}
              <div className="h-1.5 bg-terracota w-full" />

              <div className="p-5 sm:p-7">
                {/* Header editorial */}
                <div className="mb-6">
                  <p className="text-xs font-mono text-ink-muted uppercase tracking-widest mb-2">
                    📖 Biblio · Tu biblioteca inteligente
                  </p>
                  <h1 className="font-display text-3xl text-ink font-light leading-tight">
                    Tu carné digital
                  </h1>
                  <p className="text-sm text-ink-muted mt-1">
                    Para guardar tu historial con Biblio
                  </p>
                </div>

                <RegisterForm onSuccess={handleRegisterSuccess} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bienvenida / Tutorial */}
      <AnimatePresence>
        {step === 'welcome' && (
          <motion.div
            className="fixed inset-0 z-40 flex p-4 sm:p-6 bg-paper overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="w-full max-w-lg m-auto py-4"
            >
              {isNew ? (
                // ── Tutorial para nuevo usuario ────────────────────────────
                <div className="space-y-6">
                  <div>
                    <p className="text-xs font-mono text-terracota uppercase tracking-widest mb-2">
                      Bienvenido, {nombre}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl text-ink font-light">
                      ¿Cómo funciona
                      <br />
                      <span className="text-terracota">Biblio</span>?
                    </h2>
                  </div>

                  <div className="space-y-4">
                    {TUTORIAL_STEPS.map((s, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + i * 0.15 }}
                        className="flex gap-4 p-4 bg-white/60 dark:bg-paper-dark/60 border border-ink-light/20 rounded-xl"
                      >
                        <span className="text-2xl">{s.icono}</span>
                        <div className="flex-1">
                          <p className="font-medium text-sm text-ink mb-0.5">{s.titulo}</p>
                          <p className="text-xs text-ink-muted leading-relaxed">{s.desc}</p>
                          <span className="inline-block mt-2 text-xs font-mono bg-paper-dark px-2 py-0.5 rounded text-ink-soft italic">
                            "{s.chip}"
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    onClick={goToChat}
                    className="w-full py-3 bg-ink text-paper rounded-xl text-sm font-medium hover:bg-ink-soft transition-colors"
                  >
                    Comenzar a explorar →
                  </motion.button>
                </div>
              ) : (
                // ── Bienvenida para usuario que regresa ───────────────────
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-terracota/10 rounded-full flex items-center justify-center mx-auto">
                    <span className="text-3xl">📚</span>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-terracota uppercase tracking-widest mb-2">
                      ¡Qué bueno verte de nuevo!
                    </p>
                    <h2 className="font-display text-4xl text-ink font-light">
                      Hola, {nombre} 👋
                    </h2>
                    {ultimoLibro && (
                      <p className="text-sm text-ink-muted mt-2">
                        La última vez estuvimos hablando de{' '}
                        <em className="text-ink font-serif">"{ultimoLibro}"</em>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={goToChat}
                    className="px-8 py-3 bg-ink text-paper rounded-xl text-sm font-medium hover:bg-ink-soft transition-colors"
                  >
                    Ir al chat →
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
