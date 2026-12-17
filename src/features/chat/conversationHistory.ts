/**
 * Mapeo de mensajes persistidos en el backend al estado local del chat.
 */

import {
  AgentResponse,
  ChatMessage,
  EntidadesExtraidas,
  MessageRecord,
} from '@/lib/types';

const emptyEntidades: EntidadesExtraidas = {
  titulo: null,
  autor: null,
  tema: null,
  sede: null,
  referencia: null,
  referencia_ordinal: null,
};

export function agentResponseFromStored(
  conversationId: string,
  content: string,
  payload: Record<string, unknown> | null | undefined,
): AgentResponse {
  const p = payload ?? {};
  return {
    conversation_id: conversationId,
    intent: (p.intent as AgentResponse['intent']) ?? 'saludo',
    entidades: (p.entidades as EntidadesExtraidas) ?? emptyEntidades,
    libro_id: (p.libro_id as number | null) ?? null,
    libros: Array.isArray(p.libros) ? (p.libros as AgentResponse['libros']) : [],
    resultados: Array.isArray(p.resultados) ? (p.resultados as AgentResponse['resultados']) : [],
    sedes_mapa: Array.isArray(p.sedes_mapa) ? (p.sedes_mapa as AgentResponse['sedes_mapa']) : [],
    fuentes: Array.isArray(p.fuentes) ? (p.fuentes as AgentResponse['fuentes']) : [],
    accion_pendiente: null,
    recomendaciones: [],
    respuesta: typeof p.respuesta === 'string' ? p.respuesta : content,
    reglamento_tema: (p.reglamento_tema as string | null) ?? null,
    reglamento_secciones: Array.isArray(p.reglamento_secciones)
      ? (p.reglamento_secciones as AgentResponse['reglamento_secciones'])
      : [],
    guardrail_bloqueado: false,
  };
}

export function recordsToChatMessages(
  conversationId: string,
  records: MessageRecord[],
): ChatMessage[] {
  return records.map((r) => ({
    id: r.id,
    role: r.role,
    content: r.content,
    payload:
      r.role === 'assistant'
        ? agentResponseFromStored(conversationId, r.content, r.payload ?? undefined)
        : undefined,
    timestamp: new Date(r.created_at),
  }));
}