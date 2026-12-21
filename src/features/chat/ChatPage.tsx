/**
 * Página principal del chat.
 *
 * Layout:
 * - Sidebar colapsable izquierdo: historial de conversaciones.
 * - Área principal: mensajes + input.
 * - Panel de bonus accesible desde el header (Mi Estantería, Pasaporte).
 *
 * Características:
 * - Input con entrada por voz (Web Speech API).
 * - Chips de seguimiento contextuales tras cada respuesta del agente.
 * - Skeleton animado mientras carga la respuesta.
 * - Scroll automático al último mensaje.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageRenderer } from './MessageRenderer';
import { useVoiceInput } from './useVoiceInput';
import { ShelfPanel } from '@/features/shelf/ShelfPanel';
import { ReturnNotice } from '@/features/shelf/ReturnNotice';
import { PassportPanel } from '@/features/passport/PassportPanel';
import { QuizPage } from '@/features/quiz/QuizPage';
import {
  completeQuiz,
  getPassport,
  sendMessage,
  listConversations,
  getConversationMessages,
  renameConversation,
  deleteConversation,
  deleteConversations,
} from '@/lib/api';
import { recordsToChatMessages } from './conversationHistory';
import { useSessionStore } from '@/store/sessionStore';
import { AgentResponse, ChatMessage, ConversationSummary, PassportResponse } from '@/lib/types';
import { generateId, cn } from '@/lib/utils';
import { ThinkingBook } from '@/components/ui/ThinkingBook';
import { useTheme } from '@/hooks/useTheme';
import { useLibrarySound } from '@/hooks/useLibrarySound';

/** Chips de sugerencia contextual según el intent de la última respuesta */
const getContextChips = (payload?: AgentResponse): string[] => {
  if (!payload) return [];
  switch (payload.intent) {
    case 'buscar_libro':
      return payload.libros.length > 0
        ? ['¿El primero dónde está disponible?', '¿El segundo dónde está?', 'Recomiéndame más']
        : [];
    case 'disponibilidad':
      return ['¿Cuántos días me lo puedo llevar?', 'Quiero reservarlo', '¿Cuál sede me queda más cerca?'];
    case 'reglamento':
      return ['¿Y si lo devuelvo tarde?', '¿Puedo renovarlo?', '¿Cuántos libros puedo tener?'];
    case 'consulta_literaria':
      return ['¿Qué libros de este autor tienen en el catálogo?', 'Recomiéndame algo parecido'];
    case 'reserva':
      return ['Recomiéndame libros similares'];
    default:
      return [];
  }
};

export const ChatPage: React.FC = () => {
  const { nombre, activeConversationId, setActiveConversation } = useSessionStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightPanel, setRightPanel] = useState<'shelf' | 'passport' | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const restoredConversationRef = useRef<string | null>(null);
  const { isDark, toggleTheme } = useTheme();
  const { startThinking, stopThinking } = useLibrarySound(true);

  const { isSupported: voiceSupported, isListening, transcript, startListening, stopListening } =
    useVoiceInput();

  // El chat gestiona su propio scroll: bloquea el scroll del documento (evita
  // que el navegador móvil desplace la página y deje un hueco bajo el input).
  useEffect(() => {
    document.documentElement.classList.add('chat-locked');
    return () => document.documentElement.classList.remove('chat-locked');
  }, []);

  // Sincronizar transcript de voz con el input
  useEffect(() => {
    if (transcript) setInputValue(transcript);
  }, [transcript]);

  // Auto-scroll al último mensaje
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Cargar historial de conversaciones para el sidebar
  const { data: conversations } = useQuery<ConversationSummary[]>({
    queryKey: ['conversations'],
    queryFn: listConversations,
  });

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const clearSession = useSessionStore((s) => s.clearSession);

  // Pasaporte: se consulta siempre para mostrar el punto de notificación en el icono
  const { data: passport } = useQuery<PassportResponse>({
    queryKey: ['passport'],
    queryFn: getPassport,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  const hasNewBadges = passport?.badges.some((b) => b.nueva) ?? false;

  const [quizOpen, setQuizOpen] = useState(false);

  /** Cierra la sesión local y vuelve a la pantalla de ingreso por correo */
  const handleLogout = () => {
    stopThinking();
    clearSession();
    queryClient.clear(); // evita ver conversaciones del usuario anterior
    navigate('/', { replace: true });
  };

  const [convToDelete, setConvToDelete] = useState<ConversationSummary | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedConvIds, setSelectedConvIds] = useState<Set<string>>(() => new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const exitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedConvIds(new Set());
    setBulkDeleteOpen(false);
  }, []);

  const toggleConvSelected = useCallback((id: string) => {
    setSelectedConvIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const conversationList = conversations ?? [];
  const allConvsSelected =
    conversationList.length > 0 && selectedConvIds.size === conversationList.length;

  const selectAllConversations = () => {
    setSelectedConvIds(new Set(conversationList.map((c) => c.id)));
  };

  const clearConvSelection = () => setSelectedConvIds(new Set());

  const renameMutation = useMutation({
    mutationFn: ({ id, titulo }: { id: string; titulo: string }) => renameConversation(id, titulo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversations'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteConversation(id),
    onSuccess: (_data, id) => {
      if (activeConversationId === id) {
        setActiveConversation(null);
        setMessages([]);
      }
      setConvToDelete(null);
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => deleteConversations(ids),
    onSuccess: (_data, ids) => {
      if (activeConversationId && ids.includes(activeConversationId)) {
        setActiveConversation(null);
        setMessages([]);
      }
      exitSelectionMode();
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const deleteBusy = deleteMutation.isPending || bulkDeleteMutation.isPending;

  const openConversation = useCallback(
    async (conversationId: string) => {
      setActiveConversation(conversationId);
      setSidebarOpen(false);
      setHistoryError(null);
      setLoadingHistory(true);
      try {
        const records = await getConversationMessages(conversationId);
        setMessages(recordsToChatMessages(conversationId, records));
      } catch {
        setMessages([]);
        setHistoryError('No pudimos cargar el historial. Intenta de nuevo.');
      } finally {
        setLoadingHistory(false);
      }
    },
    [setActiveConversation],
  );

  // Mutation para enviar mensaje
  const sendMutation = useMutation({
    mutationFn: (text: string) => {
      startThinking(); // 🎵 sonidos mientras el agente piensa
      return sendMessage({
        message: text,
        conversation_id: activeConversationId ?? undefined,
        location: userLocation ?? undefined,
      });
    },
    onSuccess: (response: AgentResponse) => {
      stopThinking();
      setActiveConversation(response.conversation_id);
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      // El backend puede haber otorgado una insignia en este turno
      queryClient.invalidateQueries({ queryKey: ['passport'] });
      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: 'assistant',
          content: response.respuesta,
          payload: response,
          timestamp: new Date(),
        },
      ]);
    },
    onError: () => {
      stopThinking();
      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: 'assistant',
          content: 'Lo siento, ocurrió un error al procesar tu mensaje. Por favor intenta de nuevo.',
          timestamp: new Date(),
        },
      ]);
    },
  });

  useEffect(() => {
    if (!activeConversationId || loadingHistory || sendMutation.isPending) return;
    if (messages.length > 0) return;
    if (restoredConversationRef.current === activeConversationId) return;
    restoredConversationRef.current = activeConversationId;
    void openConversation(activeConversationId);
  }, [activeConversationId, loadingHistory, messages.length, openConversation, sendMutation.isPending]);

  const handleSend = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sendMutation.isPending) return;

      setInputValue('');
      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: 'user',
          content: trimmed,
          timestamp: new Date(),
        },
      ]);
      sendMutation.mutate(trimmed);
    },
    [sendMutation],
  );

  /** Test «¿Qué leo hoy?» completado: otorga la insignia y envía la consulta al agente. */
  const handleQuizComplete = useCallback(
    (message: string) => {
      setQuizOpen(false);
      setSidebarOpen(false);
      completeQuiz()
        .catch(() => undefined)
        .finally(() => queryClient.invalidateQueries({ queryKey: ['passport'] }));
      handleSend(message);
    },
    [handleSend, queryClient],
  );

  // Ruta /quiz: el test navega a /chat con el mensaje inicial en el estado del router
  const initialMessageSent = useRef(false);
  useEffect(() => {
    const initial = (location.state as { initialMessage?: string } | null)?.initialMessage;
    if (!initial || initialMessageSent.current) return;
    initialMessageSent.current = true;
    navigate('/chat', { replace: true, state: null });
    handleQuizComplete(initial);
  }, [location.state, navigate, handleQuizComplete]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(inputValue);
    }
  };

  const lastPayload = messages.findLast((m) => m.role === 'assistant')?.payload;
  const chips = getContextChips(lastPayload);

  return (
    // fixed inset-0: ocupa exactamente la zona visible (iOS/Android) sin depender de 100vh/dvh
    <div className="fixed inset-0 flex bg-paper overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {/* ── Sidebar de conversaciones ──────────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-ink/20 z-20 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              className={cn(
                'fixed inset-y-0 left-0 w-[85vw] max-w-xs bg-paper border-r border-ink-light/20',
                'z-30 flex flex-col overflow-hidden shadow-xl md:shadow-none',
                'md:relative md:z-auto md:h-full md:w-72 md:max-w-none',
              )}
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className="px-4 py-4 border-b border-ink-light/10 space-y-2">
                {selectionMode ? (
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-ink cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={allConvsSelected}
                        onChange={() => (allConvsSelected ? clearConvSelection() : selectAllConversations())}
                        className="h-4 w-4 rounded border-ink-light/40 text-terracota focus:ring-terracota/40"
                        aria-label="Seleccionar todas las conversaciones"
                      />
                      <span className="truncate">
                        {selectedConvIds.size === 0
                          ? 'Ninguna seleccionada'
                          : `${selectedConvIds.size} seleccionada${selectedConvIds.size === 1 ? '' : 's'}`}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={exitSelectionMode}
                      className="text-xs text-ink-muted hover:text-ink shrink-0"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-mono text-ink-muted uppercase tracking-wider">
                      Conversaciones
                    </p>
                    {conversationList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectionMode(true)}
                        className="text-xs text-terracota hover:text-terracota-dark font-medium shrink-0"
                      >
                        Seleccionar
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex-1 overflow-y-auto py-2">
                {conversationList.length === 0 && (
                  <p className="px-4 py-3 text-xs text-ink-muted">Aún no tienes conversaciones.</p>
                )}
                {conversationList.map((conv) => (
                  <ConversationItem
                    key={conv.id}
                    conv={conv}
                    active={activeConversationId === conv.id}
                    selectionMode={selectionMode}
                    selected={selectedConvIds.has(conv.id)}
                    onToggleSelect={() => toggleConvSelected(conv.id)}
                    onSelect={() => {
                      restoredConversationRef.current = conv.id;
                      void openConversation(conv.id);
                    }}
                    onRename={(titulo) => renameMutation.mutate({ id: conv.id, titulo })}
                    onDelete={() => setConvToDelete(conv)}
                  />
                ))}
              </div>
              <div className="px-4 py-3 border-t border-ink-light/10 space-y-2">
                {selectionMode && (
                  <button
                    type="button"
                    disabled={selectedConvIds.size === 0 || deleteBusy}
                    onClick={() => setBulkDeleteOpen(true)}
                    className="w-full text-xs py-2.5 rounded-lg bg-terracota text-white font-medium hover:bg-terracota-dark disabled:opacity-50 transition-colors"
                  >
                    Eliminar seleccionadas ({selectedConvIds.size})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    setQuizOpen(true);
                  }}
                  className="w-full text-xs text-ink-soft hover:text-terracota font-medium"
                >
                  ✨ Test: ¿Qué leo hoy?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exitSelectionMode();
                    restoredConversationRef.current = null;
                    setMessages([]);
                    setActiveConversation(null);
                    setSidebarOpen(false);
                    setHistoryError(null);
                  }}
                  className="w-full text-xs text-terracota hover:text-terracota-dark font-medium"
                >
                  + Nueva conversación
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Área principal ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b border-ink-light/20 bg-paper/90 backdrop-blur-sm">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-lg hover:bg-paper-dark transition-colors"
              aria-label="Abrir historial"
            >
              <svg width="18" height="12" viewBox="0 0 18 12" fill="none">
                <rect width="18" height="2" rx="1" fill="currentColor" />
                <rect y="5" width="13" height="2" rx="1" fill="currentColor" />
                <rect y="10" width="18" height="2" rx="1" fill="currentColor" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold text-ink leading-none flex items-center gap-1.5">
                <span>📖</span> Biblio
              </h1>
              {nombre && (
                <p className="hidden sm:block text-xs text-ink-muted mt-1 truncate">
                  Hola, <span className="text-terracota font-medium">{nombre}</span> — Biblio te atiende 🤖
                </p>
              )}
            </div>
          </div>

          {/* Acciones del header */}
          <div className="flex items-center gap-0.5 sm:gap-1 flex-shrink-0">
            {/* Toggle dark/light */}
            <HeaderIconButton
              label={isDark ? 'Modo claro' : 'Modo oscuro'}
              active={false}
              onClick={toggleTheme}
              icon={
                isDark ? (
                  // Sol
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="8" y1="1" x2="8" y2="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="8" y1="13" x2="8" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="1" y1="8" x2="3" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="13" y1="8" x2="15" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="2.93" y1="2.93" x2="4.34" y2="4.34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="11.66" y1="11.66" x2="13.07" y2="13.07" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="13.07" y1="2.93" x2="11.66" y2="4.34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="4.34" y1="11.66" x2="2.93" y2="13.07" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  // Luna
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M13 10a6 6 0 01-7-7 6 6 0 106 7z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )
              }
            />
            <HeaderIconButton
              label="Mi Estantería"
              active={rightPanel === 'shelf'}
              onClick={() => setRightPanel((p) => (p === 'shelf' ? null : 'shelf'))}
              icon={
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="1" y="12" width="14" height="2" rx="1" fill="currentColor" />
                  <rect x="2" y="4" width="3" height="8" rx="0.5" fill="currentColor" />
                  <rect x="6.5" y="2" width="3" height="10" rx="0.5" fill="currentColor" />
                  <rect x="11" y="6" width="3" height="6" rx="0.5" fill="currentColor" />
                </svg>
              }
            />
            <HeaderIconButton
              label={hasNewBadges ? 'Pasaporte Lector — ¡tienes un logro nuevo!' : 'Pasaporte Lector'}
              dot={hasNewBadges}
              active={rightPanel === 'passport'}
              onClick={() => setRightPanel((p) => (p === 'passport' ? null : 'passport'))}
              icon={
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="1" width="12" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="8" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="5" y1="11.5" x2="11" y2="11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              }
            />
            {/* Cerrar sesión (puerta) */}
            <HeaderIconButton
              label="Cerrar sesión"
              active={false}
              onClick={handleLogout}
              icon={
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M9 2H4a1 1 0 00-1 1v10a1 1 0 001 1h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M7 8h7M11.5 5.5L14 8l-2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
          </div>
        </header>

        <ReturnNotice />

        {/* Contenido: mensajes — acotado para pantallas grandes */}
        <div className="flex-1 overflow-y-auto py-4">
        <div className="max-w-3xl mx-auto px-4 space-y-4">
          {/* Mensaje de bienvenida */}
          {loadingHistory && (
            <div className="flex justify-center py-8">
              <p className="text-sm text-ink-muted font-mono">Cargando conversación…</p>
            </div>
          )}

          {historyError && !loadingHistory && (
            <div className="flex justify-center py-4">
              <p className="text-sm text-terracota">{historyError}</p>
            </div>
          )}

          {!loadingHistory && messages.length === 0 && !historyError && (
            <WelcomeMessage
              nombre={nombre}
              onChipClick={handleSend}
              onStartQuiz={() => setQuizOpen(true)}
            />
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'animate-fade-in-up',
                msg.role === 'user' ? 'flex justify-end' : 'flex justify-start',
              )}
            >
              {msg.role === 'user' ? (
                <div className="chat-bubble-user">{msg.content}</div>
              ) : (
                <div className="chat-bubble-agent max-w-[94%] sm:max-w-[90%] min-w-0">
                  {msg.payload ? (
                    <MessageRenderer
                      payload={msg.payload}
                      onQuickAction={handleSend}
                      actionsDisabled={sendMutation.isPending}
                      conversationId={activeConversationId}
                      onReservationConfirmed={(mensaje) => {
                        setMessages((prev) => [
                          ...prev,
                          {
                            id: generateId(),
                            role: 'assistant',
                            content: mensaje,
                            timestamp: new Date(),
                          },
                        ]);
                      }}
                      userLocation={userLocation}
                      onLocationShared={(loc) => {
                        setUserLocation(loc);
                        handleSend(`Mi ubicación es lat:${loc.lat}, lng:${loc.lng}`);
                      }}
                    />
                  ) : (
                    <p className="text-sm">
                      {msg.content}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {sendMutation.isPending && (
            <div className="flex justify-start">
              <div className="chat-bubble-agent">
                <ThinkingBook />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>{/* max-w-3xl */}
        </div>{/* scroll */}

        {/* Chips de seguimiento */}
        {chips.length > 0 && !sendMutation.isPending && (
          <div className="border-t border-ink-light/10 py-2">
            <div className="max-w-3xl mx-auto px-4 flex gap-2 overflow-x-auto">
              {chips.map((chip, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(chip)}
                  className={cn(
                    'flex-shrink-0 text-xs font-mono px-3 py-1.5 rounded-full',
                    'bg-paper border border-ink-light/30 text-ink-soft',
                    'hover:border-terracota/40 hover:text-terracota transition-colors',
                  )}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input del chat */}
        <div className="border-t border-ink-light/20 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="max-w-3xl mx-auto px-3 sm:px-4">
          <div className="chat-input-wrapper">
            {/* Botón de voz */}
            {voiceSupported && (
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={cn(
                  'w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg transition-colors',
                  isListening
                    ? 'bg-terracota/15 text-terracota'
                    : 'text-ink-muted hover:text-ink hover:bg-paper-dark',
                )}
                aria-label={isListening ? 'Detener dictado' : 'Dictar mensaje por voz'}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="5" y="1" width="6" height="9" rx="3" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M2 7c0 3.314 2.686 6 6 6s6-2.686 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="8" y1="13" x2="8" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                {isListening && (
                  <span className="absolute w-2 h-2 bg-terracota rounded-full top-0 right-0 animate-pulse" />
                )}
              </button>
            )}

            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="¿Qué libro buscas hoy?"
              rows={1}
              className={cn(
                'flex-1 resize-none bg-transparent text-base sm:text-sm text-ink placeholder:text-ink-muted/60',
                'focus:outline-none py-1 max-h-32',
              )}
              aria-label="Escribe tu mensaje"
              disabled={sendMutation.isPending}
            />

            <button
              type="button"
              onClick={() => handleSend(inputValue)}
              disabled={!inputValue.trim() || sendMutation.isPending}
              className={cn(
                'w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg transition-colors',
                inputValue.trim() && !sendMutation.isPending
                  ? 'bg-ink text-paper hover:bg-ink-soft'
                  : 'text-ink-muted/40 cursor-not-allowed',
              )}
              aria-label="Enviar mensaje"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M12 7L2 2l2 5-2 5 10-5z" fill="currentColor" />
              </svg>
            </button>
          </div>
          <p className="hidden sm:block text-2xs text-ink-muted/50 text-center mt-1.5 font-mono">
            Enter para enviar · Shift+Enter nueva línea
          </p>
          </div>{/* max-w-3xl */}
        </div>
      </div>

      {/* ── Paneles laterales derecho ──────────────────────────────────── */}
      <AnimatePresence>
        {rightPanel === 'shelf' && (
          <ShelfPanel onClose={() => setRightPanel(null)} />
        )}
        {rightPanel === 'passport' && (
          <PassportPanel onClose={() => setRightPanel(null)} />
        )}
      </AnimatePresence>

      {/* ── Test lector «¿Qué leo hoy?» ────────────────────────────────── */}
      <AnimatePresence>
        {quizOpen && (
          <motion.div
            className="fixed inset-0 z-40 bg-paper overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              onClick={() => setQuizOpen(false)}
              className="absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-paper-dark transition-colors"
              aria-label="Cerrar test"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M11 3L3 11M3 3l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <QuizPage onComplete={handleQuizComplete} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Confirmación de eliminación ────────────────────────────────── */}
      <AnimatePresence>
        {convToDelete && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deleteBusy && setConvToDelete(null)}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-conv-title"
              className="w-full max-w-sm bg-paper border border-ink-light/20 rounded-2xl shadow-2xl p-6"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="delete-conv-title" className="font-display text-lg text-ink font-semibold">
                ¿Eliminar conversación?
              </h3>
              <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                ¿Seguro que deseas borrar{' '}
                <strong className="text-ink">“{convToDelete.titulo}”</strong>? Se eliminarán
                todos sus mensajes y no se puede deshacer.
              </p>
              {deleteMutation.isError && (
                <p className="text-xs text-terracota mt-2">No se pudo eliminar. Intenta de nuevo.</p>
              )}
              <div className="flex justify-end gap-2 mt-5">
                <button
                  onClick={() => setConvToDelete(null)}
                  disabled={deleteBusy}
                  className="px-4 py-2 text-sm rounded-lg border border-ink-light/30 text-ink-soft hover:bg-paper-dark transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => deleteMutation.mutate(convToDelete.id)}
                  disabled={deleteBusy}
                  className="px-4 py-2 text-sm rounded-lg bg-terracota text-white font-medium hover:bg-terracota-dark disabled:opacity-60 transition-colors"
                >
                  {deleteMutation.isPending ? 'Eliminando…' : 'Sí, eliminar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Confirmación eliminación múltiple ───────────────────────────── */}
      <AnimatePresence>
        {bulkDeleteOpen && selectedConvIds.size > 0 && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deleteBusy && setBulkDeleteOpen(false)}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="bulk-delete-conv-title"
              className="w-full max-w-sm bg-paper border border-ink-light/20 rounded-2xl shadow-2xl p-6"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="bulk-delete-conv-title" className="font-display text-lg text-ink font-semibold">
                ¿Eliminar {selectedConvIds.size} conversación{selectedConvIds.size === 1 ? '' : 'es'}?
              </h3>
              <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                Se borrarán todos los mensajes de las conversaciones seleccionadas. Esta acción no se
                puede deshacer.
              </p>
              {bulkDeleteMutation.isError && (
                <p className="text-xs text-terracota mt-2">No se pudieron eliminar todas. Intenta de nuevo.</p>
              )}
              <div className="flex justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setBulkDeleteOpen(false)}
                  disabled={deleteBusy}
                  className="px-4 py-2 text-sm rounded-lg border border-ink-light/30 text-ink-soft hover:bg-paper-dark transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => bulkDeleteMutation.mutate([...selectedConvIds])}
                  disabled={deleteBusy}
                  className="px-4 py-2 text-sm rounded-lg bg-terracota text-white font-medium hover:bg-terracota-dark disabled:opacity-60 transition-colors"
                >
                  {bulkDeleteMutation.isPending ? 'Eliminando…' : 'Sí, eliminar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Item de conversación (renombrar / eliminar) ───────────────────────────────

const ConversationItem: React.FC<{
  conv: ConversationSummary;
  active: boolean;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onSelect: () => void;
  onRename: (titulo: string) => void;
  onDelete: () => void;
}> = ({
  conv,
  active,
  selectionMode = false,
  selected = false,
  onToggleSelect,
  onSelect,
  onRename,
  onDelete,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(conv.titulo);

  const startEdit = () => {
    setDraft(conv.titulo);
    setEditing(true);
  };

  const commit = () => {
    const value = draft.trim();
    setEditing(false);
    if (value && value !== conv.titulo) onRename(value.slice(0, 80));
  };

  const handleRowClick = () => {
    if (selectionMode) onToggleSelect?.();
    else onSelect();
  };

  return (
    <div
      className={cn(
        'group relative px-4 py-2.5 hover:bg-paper-dark transition-colors',
        active && !selectionMode && 'bg-terracota/5 border-r-2 border-terracota',
        selectionMode && selected && 'bg-terracota/10',
      )}
    >
      {editing && !selectionMode ? (
        <input
          autoFocus
          value={draft}
          maxLength={80}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') setEditing(false);
          }}
          aria-label="Nuevo nombre de la conversación"
          className="w-full text-sm bg-paper border border-terracota/50 rounded px-2 py-1 text-ink focus:outline-none"
        />
      ) : (
        <>
          <div className={cn('flex items-start gap-3', selectionMode ? 'pr-2' : 'pr-14')}>
            {selectionMode && (
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onToggleSelect?.()}
                onClick={(e) => e.stopPropagation()}
                className="mt-1 h-4 w-4 shrink-0 rounded border-ink-light/40 text-terracota focus:ring-terracota/40"
                aria-label={`Seleccionar ${conv.titulo}`}
              />
            )}
            <button type="button" onClick={handleRowClick} className="flex-1 min-w-0 text-left">
              <p className="text-sm text-ink truncate">{conv.titulo}</p>
              <p className="text-2xs text-ink-muted font-mono mt-0.5">
                {conv.message_count} mensajes
              </p>
            </button>
          </div>
          {!selectionMode && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              onClick={startEdit}
              title="Renombrar"
              aria-label={`Renombrar ${conv.titulo}`}
              className="w-6 h-6 flex items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-paper"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                <path d="M11 2l3 3-8 8H3v-3l8-8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              onClick={onDelete}
              title="Eliminar"
              aria-label={`Eliminar ${conv.titulo}`}
              className="w-6 h-6 flex items-center justify-center rounded text-ink-muted hover:text-terracota hover:bg-paper"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                <path d="M3 4h10M6 4V2.5h4V4M5 4l.5 9h5L11 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          )}
        </>
      )}
    </div>
  );
};

// ── Subcomponentes ────────────────────────────────────────────────────────────

const HeaderIconButton: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  /** Muestra un punto de notificación sobre el icono. */
  dot?: boolean;
}> = ({ label, active, onClick, icon, dot = false }) => (
  <button
    onClick={onClick}
    title={label}
    aria-label={label}
    aria-pressed={active}
    className={cn(
      'relative w-9 h-9 flex items-center justify-center rounded-lg transition-colors',
      active
        ? 'bg-terracota/15 text-terracota'
        : 'text-ink-muted hover:text-ink hover:bg-paper-dark',
    )}
  >
    {icon}
    {dot && (
      <span className="absolute top-1 right-1 flex h-2.5 w-2.5" aria-hidden>
        <span className="absolute inline-flex h-full w-full rounded-full bg-terracota opacity-70 animate-ping" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-terracota border border-paper" />
      </span>
    )}
  </button>
);

const WelcomeMessage: React.FC<{
  nombre: string | null;
  onChipClick: (text: string) => void;
  onStartQuiz: () => void;
}> = ({ nombre, onChipClick, onStartQuiz }) => {
  const ejemplos = [
    '¿Tienen algo de García Márquez?',
    'Una novela corta sobre el mar',
    '¿Algo sobre la violencia en Colombia?',
    '¿Cuántos días puedo llevarme un libro?',
  ];

  return (
    <div className="flex justify-center py-6">
      <div className="max-w-sm text-center space-y-4">
        <div className="w-14 h-14 bg-terracota/10 rounded-full flex items-center justify-center mx-auto">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <rect x="3" y="3" width="16" height="22" rx="2" fill="#B5562F" opacity="0.2" />
            <rect x="5" y="5" width="12" height="18" rx="1" fill="#F3EEE4" />
            <rect x="3" y="3" width="3" height="22" rx="1.5" fill="#B5562F" />
            <line x1="8" y1="10" x2="14" y2="10" stroke="#B5562F" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="8" y1="13" x2="14" y2="13" stroke="#B5562F" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="8" y1="16" x2="11" y2="16" stroke="#B5562F" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h2 className="font-display text-xl text-ink">
            {nombre ? `¿En qué te ayudo, ${nombre}? 📚` : '¿Qué libro buscas?'}
          </h2>
          <p className="text-sm text-ink-muted mt-1">
            Soy <strong className="text-terracota font-semibold">Biblio</strong>, tu biblioteca inteligente. Busco libros, consulto disponibilidad y resuelvo dudas del reglamento.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {ejemplos.map((ej, i) => (
            <button
              key={i}
              onClick={() => onChipClick(ej)}
              className={cn(
                'text-xs px-3 py-1.5 rounded-full font-mono',
                'bg-paper border border-ink-light/30 text-ink-soft',
                'hover:border-terracota/40 hover:text-terracota transition-colors',
              )}
            >
              {ej}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onStartQuiz}
          className="text-sm px-4 py-2 rounded-full bg-terracota/10 text-terracota border border-terracota/30 hover:bg-terracota/20 transition-colors font-medium"
        >
          ✨ ¿No sabes qué leer? Haz el test
        </button>
      </div>
    </div>
  );
};
