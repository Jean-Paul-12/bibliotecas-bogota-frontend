/**
 * Tipos compartidos del frontend, alineados con los schemas del backend.
 * Todos los tipos se corresponden 1:1 con los modelos Pydantic del agente.
 */

// ── Autenticación ─────────────────────────────────────────────────────────────

export interface CheckEmailResponse {
  exists: boolean;
  email: string;
}

export interface RegisterRequest {
  email: string;
  nombre: string;
  apellido: string;
  acepta_habeas_data: true;
}

export interface SessionResponse {
  is_new: boolean;
  user_id: string;
  email: string;
  nombre: string;
  ultimo_libro: string | null;
  conversation_count: number;
}

// ── Chat ──────────────────────────────────────────────────────────────────────

export type IntentType =
  | 'buscar_libro'
  | 'disponibilidad'
  | 'reglamento'
  | 'consulta_literaria'
  | 'fuera_alcance'
  | 'sede_cercana'
  | 'recomendacion'
  | 'reserva'
  | 'saludo';

export interface EntidadesExtraidas {
  titulo: string | null;
  autor: string | null;
  tema: string | null;
  sede: string | null;
  referencia: string | null;
  referencia_ordinal: number | null;
}

export interface DisponibilidadItem {
  sede: string;
  sede_id: number;
  estado: 'disponible' | 'prestado';
  fecha_devolucion: string | null;
}

export interface LibroResultado {
  id: number;
  titulo: string;
  autor: string;
  genero: string;
  anio: number;
  paginas: number;
  sinopsis: string;
}

export interface SedeMapaItem {
  id: number;
  nombre: string;
  direccion: string;
  horario: string;
  lat: number;
  lng: number;
  tiene_disponible: boolean;
  distancia_km?: number | null;
}

export interface FuenteInfo {
  tipo: 'reglamento' | 'catalogo' | 'ejemplar';
  seccion: string;
  texto: string | null;
}

export interface AccionPendiente {
  pending_id: string;
  tipo: 'reserva';
  libro_titulo: string;
  sede_nombre: string;
  expires_at: string;
  dias_recogida?: number;
}

export interface RecomendacionItem {
  libro: LibroResultado;
  razon: string;
}

export interface AgentResponse {
  conversation_id: string;
  intent: IntentType;
  entidades: EntidadesExtraidas;
  libro_id: number | null;
  libros: LibroResultado[];
  resultados: DisponibilidadItem[];
  sedes_mapa: SedeMapaItem[];
  fuentes: FuenteInfo[];
  accion_pendiente: AccionPendiente | null;
  recomendaciones: RecomendacionItem[];
  respuesta: string;
  reglamento_tema: string | null;
  reglamento_secciones: ReglamentoSection[];
  guardrail_bloqueado: boolean;
}

export interface ReglamentoSection {
  id: string;
  titulo: string;
  icon: string;
  texto: string;
  titulo_md?: string;
}

export interface ChatRequest {
  conversation_id?: string;
  message: string;
  location?: { lat: number; lng: number };
}

/** Mensaje local del chat (incluye el payload completo del agente) */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  payload?: AgentResponse;
  timestamp: Date;
}

export interface ConversationSummary {
  id: string;
  titulo: string;
  created_at: string;
  message_count: number;
}

/** Mensaje almacenado en Supabase (GET /conversations/:id/messages) */
export interface MessageRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  payload?: Record<string, unknown> | null;
  created_at: string;
}

// ── Sedes ─────────────────────────────────────────────────────────────────────

export interface SedePublic {
  id: number;
  nombre: string;
  direccion: string;
  horario: string;
  lat: number;
  lng: number;
}

// ── Reservas ─────────────────────────────────────────────────────────────────

export interface ReservationResponse {
  reservation_id: string | null;
  status: 'confirmada' | 'cancelada' | 'expirada' | 'conflicto' | 'requiere_aceptacion';
  libro_titulo: string;
  sede_nombre: string;
  sede_direccion?: string | null;
  fecha_limite_recogida: string | null;
  /** Día elegido para recoger (YYYY-MM-DD). */
  fecha_recogida?: string | null;
  /** Último día para devolver (YYYY-MM-DD). */
  fecha_devolucion_prevista?: string | null;
  mensaje: string;
}

/** Ciclo de vida de una reserva en Mi Estantería */
export type ReservaStatus =
  | 'reservada'
  | 'en_prestamo'
  | 'devuelta'
  | 'cancelada'
  | 'vencida';

/** Transiciones que el usuario puede simular */
export type ReservaAccion = 'recoger' | 'devolver' | 'cancelar';

export interface ShelfItem {
  reservation_id: string;
  libro_id: number;
  titulo: string;
  autor: string;
  sede_nombre: string;
  sede_direccion: string | null;
  status: ReservaStatus;
  fecha_reserva: string | null;
  /** Fecha límite para recoger el libro en la sede */
  fecha_limite: string | null;
  /** Día elegido para recoger (YYYY-MM-DD). */
  fecha_recogida_programada: string | null;
  fecha_recogida: string | null;
  /** Fecha límite para devolver (15 días tras recoger) */
  fecha_limite_devolucion: string | null;
  fecha_devuelta: string | null;
}

// ── Pasaporte ─────────────────────────────────────────────────────────────────

export interface BadgeItem {
  badge_id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  obtenida_at: string | null;
  /** Obtenida y el usuario aún no vio la felicitación. */
  nueva: boolean;
}

export interface PassportResponse {
  badges: BadgeItem[];
  sedes_visitadas: number[];
  total_reservas: number;
}
