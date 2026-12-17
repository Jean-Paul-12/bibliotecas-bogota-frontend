/**
 * Modal de política de tratamiento de datos personales (Habeas Data).
 *
 * Características de accesibilidad:
 * - Focus trap: el foco no puede salir del modal mientras está abierto.
 * - Cierre con tecla Escape.
 * - role="dialog" con aria-labelledby y aria-modal.
 * - Scroll interno para textos largos.
 * - Botón "Acepto" marca la casilla del formulario padre y cierra el modal.
 */

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HABEAS_DATA_TITULO, HABEAS_DATA_TEXTO, HABEAS_DATA_VERSION } from './habeasData';
import { cn } from '@/lib/utils';

interface HabeasDataModalProps {
  /** Si el modal está visible */
  isOpen: boolean;
  /** Callback para cerrar sin aceptar */
  onClose: () => void;
  /** Callback para aceptar (marca la casilla y cierra) */
  onAccept: () => void;
}

/**
 * Modal con la política completa de Habeas Data.
 * Se abre desde el enlace "Ver más" en el formulario de registro.
 */
export const HabeasDataModal: React.FC<HabeasDataModalProps> = ({
  isOpen,
  onClose,
  onAccept,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Focus trap y manejo de Escape
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      // Focus trap
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  // Renderizar el markdown básico del texto
  const renderMarkdown = (text: string) => {
    return text.split('\n').map((line, i) => {
      if (line.startsWith('## ')) {
        return (
          <h3 key={i} className="font-display text-lg font-semibold text-ink mt-5 mb-2">
            {line.replace('## ', '')}
          </h3>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <li key={i} className="ml-4 text-ink-soft text-sm mb-1">
            {line.replace('- ', '').replace(/\*\*(.*?)\*\*/g, '$1')}
          </li>
        );
      }
      if (line.startsWith('---')) {
        return <hr key={i} className="border-ink-light/20 my-3" />;
      }
      if (line.trim() === '') return <div key={i} className="h-1" />;

      // Procesar negritas inline
      const parts = line.split(/\*\*(.*?)\*\*/g);
      return (
        <p key={i} className="text-sm text-ink-soft leading-relaxed mb-1">
          {parts.map((part, j) =>
            j % 2 === 1 ? (
              <strong key={j} className="font-semibold text-ink">
                {part}
              </strong>
            ) : (
              part
            ),
          )}
        </p>
      );
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink/50 z-50"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="habeas-data-title"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'fixed inset-x-4 top-[5vh] bottom-[5vh] z-50',
              'md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl',
              'bg-paper rounded-2xl shadow-2xl border border-ink-light/20',
              'flex flex-col overflow-hidden',
            )}
          >
            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-ink-light/20">
              <div>
                <p className="text-xs font-mono text-ink-muted uppercase tracking-widest mb-1">
                  Versión {HABEAS_DATA_VERSION}
                </p>
                <h2 id="habeas-data-title" className="font-display text-xl font-semibold text-ink">
                  {HABEAS_DATA_TITULO}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                onClick={onClose}
                className={cn(
                  'w-8 h-8 flex items-center justify-center rounded-lg',
                  'text-ink-muted hover:text-ink hover:bg-paper-dark',
                  'transition-colors focus-visible:ring-2 focus-visible:ring-terracota',
                )}
                aria-label="Cerrar política de privacidad"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Contenido con scroll */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {renderMarkdown(HABEAS_DATA_TEXTO)}
            </div>

            {/* Footer con acciones */}
            <div className="px-6 pb-6 pt-4 border-t border-ink-light/20 flex gap-3 justify-end">
              <button
                onClick={onClose}
                className={cn(
                  'px-4 py-2 text-sm font-medium text-ink-soft',
                  'border border-ink-light/30 rounded-lg',
                  'hover:bg-paper-dark transition-colors',
                )}
              >
                Cerrar
              </button>
              <button
                onClick={onAccept}
                className={cn(
                  'px-5 py-2 text-sm font-medium text-paper',
                  'bg-terracota rounded-lg',
                  'hover:bg-terracota-dark transition-colors',
                  'focus-visible:ring-2 focus-visible:ring-terracota focus-visible:ring-offset-2',
                )}
              >
                Acepto la política
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
