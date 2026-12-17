/**
 * Store global de sesión con Zustand.
 *
 * La autenticación es por correo validado en el backend (sin JWT propio).
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SessionState {
  email: string | null;
  userId: string | null;
  nombre: string | null;
  isNew: boolean;
  ultimoLibro: string | null;
  activeConversationId: string | null;

  setSession: (params: {
    email: string;
    userId: string;
    nombre: string;
    isNew: boolean;
    ultimoLibro: string | null;
  }) => void;
  setActiveConversation: (id: string | null) => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      email: null,
      userId: null,
      nombre: null,
      isNew: false,
      ultimoLibro: null,
      activeConversationId: null,

      setSession: ({ email, userId, nombre, isNew, ultimoLibro }) => {
        set({ email, userId, nombre, isNew, ultimoLibro });
      },

      setActiveConversation: (id) => set({ activeConversationId: id }),

      clearSession: () => {
        set({
          email: null,
          userId: null,
          nombre: null,
          isNew: false,
          ultimoLibro: null,
          activeConversationId: null,
        });
      },
    }),
    {
      name: 'bibliotecas-session',
      partialize: (state) => ({
        email: state.email,
        userId: state.userId,
        nombre: state.nombre,
        ultimoLibro: state.ultimoLibro,
        activeConversationId: state.activeConversationId,
      }),
    },
  ),
);