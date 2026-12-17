import { AgentResponse, LibroResultado } from './types';

function norm(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

/** Coincide autor de catálogo con el autor pedido en la búsqueda. */
export function autorCoincide(autorLibro: string, autorBuscado: string): boolean {
  const a = norm(autorLibro);
  const q = norm(autorBuscado);
  if (!a || !q) return true;
  if (a.includes(q) || q.includes(a)) return true;
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length >= 2) {
    return tokens.every((t) => a.includes(t));
  }
  return tokens.length === 1 ? a.includes(tokens[0]) : false;
}

/** Lista de carrusel alineada con búsqueda por autor (no mezclar Isaacs con García Márquez). */
export function librosParaMostrar(payload: AgentResponse): LibroResultado[] {
  const { libros, intent, entidades } = payload;
  if (!libros.length) return libros;
  const autor = entidades?.autor?.trim();
  if (intent === 'buscar_libro' && autor) {
    const filtrados = libros.filter((l) => autorCoincide(l.autor, autor));
    return filtrados.length > 0 ? filtrados : libros;
  }
  return libros;
}