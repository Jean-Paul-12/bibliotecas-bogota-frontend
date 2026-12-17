/**
 * Router principal de la aplicación.
 *
 * Rutas:
 * - /         → OnboardingPage (registro/login + intro)
 * - /chat     → ChatPage (requiere autenticación)
 * - /quiz     → QuizPage (test lector ¿qué leo hoy?)
 * - *         → Redirect a /
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { ChatPage } from '@/features/chat/ChatPage';
import { QuizPage } from '@/features/quiz/QuizPage';
import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/hooks/useTheme';

/** Guard de autenticación: redirige a / si no hay sesión activa. */
const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const email = useSessionStore((s) => s.email);
  if (!email) return <Navigate to="/" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  // Aplica el tema guardado desde la primera pantalla (intro / login)
  useTheme();

  return (
    <Routes>
      <Route path="/" element={<OnboardingPage />} />
      <Route
        path="/chat"
        element={
          <RequireAuth>
            <ChatPage />
          </RequireAuth>
        }
      />
      <Route
        path="/quiz"
        element={
          <RequireAuth>
            <QuizPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
