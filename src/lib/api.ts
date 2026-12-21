/**
 * Cliente HTTP centralizado para comunicarse con el backend FastAPI.
 */

import axios, { AxiosError, type AxiosInstance } from 'axios';
import {
  AgentResponse,
  ChatRequest,
  CheckEmailResponse,
  ConversationSummary,
  MessageRecord,
  PassportResponse,
  RegisterRequest,
  ReservaAccion,
  ReservationResponse,
  SessionResponse,
  ReglamentoSection,
  SedePublic,
  ShelfItem,
} from './types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const raw = localStorage.getItem('bibliotecas-session');
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { state?: { email?: string; userId?: string } };
      const email = parsed.state?.email;
      const userId = parsed.state?.userId;
      if (email) config.headers['X-User-Email'] = email;
      if (userId) config.headers['X-User-Id'] = userId;
    } catch {
      /* ignore */
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('bibliotecas-session');
      window.location.href = '/';
    }
    return Promise.reject(error);
  },
);

export async function checkEmail(email: string): Promise<CheckEmailResponse> {
  const response = await apiClient.post<CheckEmailResponse>('/auth/check-email', { email });
  return response.data;
}

export async function login(email: string): Promise<SessionResponse> {
  const response = await apiClient.post<SessionResponse>('/auth/login', { email });
  return response.data;
}

export async function register(data: RegisterRequest): Promise<SessionResponse> {
  const response = await apiClient.post<SessionResponse>('/auth/register', data);
  return response.data;
}

export async function sendMessage(data: ChatRequest): Promise<AgentResponse> {
  const response = await apiClient.post<AgentResponse>('/chat', data);
  return response.data;
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const response = await apiClient.get<ConversationSummary[]>('/conversations');
  return response.data;
}

export async function renameConversation(id: string, titulo: string): Promise<void> {
  await apiClient.patch(`/conversations/${id}`, { titulo });
}

export async function deleteConversation(id: string): Promise<void> {
  await apiClient.delete(`/conversations/${id}`);
}

/** Elimina varias conversaciones en paralelo (misma API que una sola). */
export async function deleteConversations(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await Promise.all(ids.map((id) => deleteConversation(id)));
}

export async function getConversationMessages(conversationId: string): Promise<MessageRecord[]> {
  const response = await apiClient.get<MessageRecord[]>(
    `/conversations/${conversationId}/messages`,
  );
  return response.data;
}

export async function confirmReservation(
  pendingId: string,
  fechaRecogida: string,
  conversationId?: string | null,
  aceptaDevolucionAnticipada = false,
): Promise<ReservationResponse> {
  const response = await apiClient.post<ReservationResponse>(`/reservations/${pendingId}/confirm`, {
    fecha_recogida: fechaRecogida,
    conversation_id: conversationId ?? undefined,
    acepta_devolucion_anticipada: aceptaDevolucionAnticipada,
  });
  return response.data;
}

/** Cambia el día de recogida de una reserva que aún no se ha retirado. */
export async function rescheduleReservation(
  reservationId: string,
  fechaRecogida: string,
  aceptaDevolucionAnticipada = false,
): Promise<ShelfItem> {
  const response = await apiClient.post<ShelfItem>(`/reservations/${reservationId}/reagendar`, {
    fecha_recogida: fechaRecogida,
    acepta_devolucion_anticipada: aceptaDevolucionAnticipada,
  });
  return response.data;
}

export async function cancelReservation(pendingId: string): Promise<ReservationResponse> {
  const response = await apiClient.post<ReservationResponse>(`/reservations/${pendingId}/cancel`);
  return response.data;
}

/**
 * Simula recoger, devolver o cancelar una reserva (Mi Estantería).
 * @param reservationId - UUID de la reserva.
 * @param accion - Transición a aplicar.
 * @returns La reserva con su nuevo estado.
 */
export async function updateReservationStatus(
  reservationId: string,
  accion: ReservaAccion,
): Promise<ShelfItem> {
  const response = await apiClient.post<ShelfItem>(`/reservations/${reservationId}/estado`, { accion });
  return response.data;
}

export async function listSedes(): Promise<SedePublic[]> {
  const response = await apiClient.get<SedePublic[]>('/sedes');
  return response.data;
}

export async function getReglamentoSections(): Promise<ReglamentoSection[]> {
  const response = await apiClient.get<ReglamentoSection[]>('/reglamento/sections');
  return response.data;
}

export async function getShelf(): Promise<ShelfItem[]> {
  const response = await apiClient.get<ShelfItem[]>('/me/shelf');
  return response.data;
}

export async function getPassport(): Promise<PassportResponse> {
  const response = await apiClient.get<PassportResponse>('/me/passport');
  return response.data;
}

/** Marca las insignias nuevas como vistas (apaga la notificación del icono). */
export async function markBadgesSeen(): Promise<void> {
  await apiClient.post('/me/passport/vistas');
}

/** Registra que el usuario completó el test «¿Qué leo hoy?» (otorga la insignia). */
export async function completeQuiz(): Promise<{ nueva: boolean }> {
  const response = await apiClient.post<{ nueva: boolean }>('/me/quiz/completado');
  return response.data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete('/me');
}