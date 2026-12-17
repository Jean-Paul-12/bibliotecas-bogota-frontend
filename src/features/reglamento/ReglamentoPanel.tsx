/**
 * Panel de reglamento: respuesta focalizada + acceso al texto completo por sección.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { getReglamentoSections } from '@/lib/api';
import { ReglamentoSection } from '@/lib/types';
import { REGLAMENTO_FALLBACK } from '@/data/reglamentoFallback';
import { cn } from '@/lib/utils';

const ICONS: Record<string, string> = {
  badge: '🪪',
  book: '📚',
  refresh: '🔁',
  bookmark: '📌',
  alert: '⚠️',
  shield: '🛡️',
  clock: '🕐',
};

function normalizeReglamentoText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/^#+\s*/gm, '')
    .replace(/\n#+\s*/g, '\n')
    .trim();
}

interface ReglamentoPanelProps {
  temaActivo?: string | null;
  fuentes?: { seccion: string; texto: string | null }[];
  seccionesIniciales?: ReglamentoSection[];
}

export const ReglamentoPanel: React.FC<ReglamentoPanelProps> = ({
  temaActivo,
  fuentes = [],
  seccionesIniciales = [],
}) => {
  const hasInitial = seccionesIniciales.some((s) => s.texto?.trim());

  const { data: fromApi, isError } = useQuery({
    queryKey: ['reglamento', 'sections'],
    queryFn: getReglamentoSections,
    enabled: !hasInitial,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const sections = useMemo(() => {
    if (hasInitial) return seccionesIniciales;
    const apiList = fromApi?.filter((s) => s.texto?.trim()) ?? [];
    if (apiList.length > 0) return apiList;
    if (isError || (fromApi && apiList.length === 0)) return REGLAMENTO_FALLBACK;
    return fromApi?.length ? fromApi : REGLAMENTO_FALLBACK;
  }, [hasInitial, seccionesIniciales, fromApi, isError]);

  const [modal, setModal] = useState<'all' | string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const activeSection = sections.find((s) => s.id === temaActivo);
  const loading = !hasInitial && !fromApi && !isError;

  const openSection = (id: string) => setModal(id);
  const openAll = () => setModal('all');
  const close = () => setModal(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modal) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [modal]);

  const modalNode =
    typeof document !== 'undefined' ? (
      <dialog
        ref={dialogRef}
        className="reglamento-dialog"
        onClose={() => setModal(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
      >
        {modal && (
          <ReglamentoModalBody
            sections={sections}
            mode={modal}
            onClose={close}
          />
        )}
      </dialog>
    ) : null;

  return (
    <div className="space-y-3 mt-2 relative z-10">
      {activeSection?.texto && (
        <div className="flex items-start gap-3 rounded-xl border border-terracota/25 bg-terracota/5 p-3">
          <span className="text-2xl leading-none" aria-hidden>
            {ICONS[activeSection.icon] ?? '📋'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-mono uppercase tracking-wider text-terracota/80 mb-1">
              Enfoque · {activeSection.titulo}
            </p>
            <ReglamentoTexto texto={activeSection.texto} compact />
          </div>
        </div>
      )}

      {fuentes.length > 0 && !activeSection?.texto && (
        <div className="space-y-2">
          {fuentes.map((f, i) => (
            <div key={i} className="border-l-2 border-terracota/40 pl-3 py-1">
              <p className="text-2xs font-mono text-terracota/70 uppercase tracking-wider mb-1">
                {f.seccion}
              </p>
              {f.texto && (
                <p className="text-xs text-ink-soft font-serif italic line-clamp-4">
                  {normalizeReglamentoText(f.texto)}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div>
        <p className="text-2xs font-mono text-ink-muted uppercase tracking-wider mb-2">
          Reglamento completo
        </p>
        <div className="flex flex-wrap gap-2">
          {loading ? (
            <span className="text-xs text-ink-muted">Cargando…</span>
          ) : (
            sections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  openSection(s.id);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border transition-colors cursor-pointer',
                  temaActivo === s.id
                    ? 'border-terracota bg-terracota/15 text-terracota'
                    : 'border-ink-light/25 bg-paper hover:bg-paper-dark text-ink',
                )}
              >
                <span>{ICONS[s.icon] ?? '📄'}</span>
                {s.titulo}
              </button>
            ))
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openAll();
            }}
            disabled={loading || sections.length === 0}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-verde/15 text-verde border border-verde/30 hover:bg-verde/25 disabled:opacity-50 cursor-pointer"
          >
            📖 Ver todo el reglamento
          </button>
        </div>
      </div>

      {modalNode && createPortal(modalNode, document.body)}
    </div>
  );
};

const ReglamentoModalBody: React.FC<{
  sections: ReglamentoSection[];
  mode: 'all' | string;
  onClose: () => void;
}> = ({ sections, mode, onClose }) => {
  const showAll = mode === 'all';
  const single = !showAll ? sections.find((s) => s.id === mode) : null;

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-ink-light/15 shrink-0">
        <h2 className="font-display text-lg text-ink m-0">
          {showAll ? 'Reglamento de préstamo' : single?.titulo ?? 'Reglamento'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-ink-muted hover:text-ink text-sm px-2 py-1 rounded-lg cursor-pointer"
          aria-label="Cerrar"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-6">
        {showAll
          ? sections.map((s) => (
              <article key={s.id}>
                <h3 className="flex items-center gap-2 font-display text-base text-terracota mb-2 m-0">
                  <span>{ICONS[s.icon] ?? '📄'}</span>
                  {s.titulo}
                </h3>
                <ReglamentoTexto texto={s.texto} />
              </article>
            ))
          : single ? (
              <article>
                <ReglamentoTexto texto={single.texto} />
              </article>
            ) : (
              <p className="text-sm text-ink-muted">No se pudo cargar esta sección.</p>
            )}
      </div>
      <div className="px-4 py-3 border-t border-ink-light/15 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-terracota text-white text-sm font-medium cursor-pointer"
        >
          Entendido
        </button>
      </div>
    </>
  );
};

const ReglamentoTexto: React.FC<{ texto: string; compact?: boolean }> = ({
  texto,
  compact,
}) => {
  const normalized = normalizeReglamentoText(texto);
  const blocks = normalized.split(/\n+/).filter(Boolean);
  if (blocks.length === 0) {
    return <p className="text-sm text-ink-muted italic">Sin contenido para mostrar.</p>;
  }
  return (
    <div className={cn('text-sm text-ink leading-relaxed space-y-2', compact && 'text-xs')}>
      {blocks.map((line, i) => {
        const bullet = line.trim().startsWith('-');
        if (bullet) {
          return (
            <p key={i} className="flex gap-2 pl-1 m-0">
              <span className="text-terracota shrink-0">•</span>
              <span>{line.replace(/^\-\s*/, '')}</span>
            </p>
          );
        }
        return (
          <p key={i} className="m-0">
            {line}
          </p>
        );
      })}
    </div>
  );
};