/**
 * Utilidades generales compartidas por todos los features.
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Combina clases de Tailwind de forma segura, resolviendo conflictos.
 * @param inputs - Clases a combinar (strings, objetos, arrays).
 * @returns String de clases Tailwind sin conflictos.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Genera un ID único para mensajes locales del chat.
 * @returns UUID v4-like string.
 */
export function generateId(): string {
  return crypto.randomUUID();
}

/**
 * Mapea un género literario a su color de lomo de ficha.
 * @param genero - Género literario del libro.
 * @returns Color CSS hex.
 */
export function getGeneroColor(genero: string): string {
  const map: Record<string, string> = {
    'Novela': '#7B4F3A',
    'Cuentos': '#3A5F7B',
    'Memorias': '#5A4F7B',
    'Ensayo': '#3A6B4C',
    'Ciencia ficción': '#4F6B7B',
    'Infantil': '#7B6B3A',
    'Terror': '#5C3A3A',
    'Divulgación científica': '#3A5A5C',
  };
  return map[genero] ?? '#6B6560';
}

/**
 * Formatea una fecha ISO a formato legible en español colombiano.
 * @param isoDate - Fecha en formato ISO.
 * @returns Fecha formateada (ej: "9 de enero de 2027").
 */
export function formatDate(isoDate: string): string {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
      ? new Date(`${isoDate}T12:00:00`)
      : new Date(isoDate);
    return date.toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

/**
 * Trunca un texto a N caracteres agregando "..." al final.
 * @param text - Texto a truncar.
 * @param maxLen - Longitud máxima.
 * @returns Texto truncado.
 */
export function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 3) + '...';
}
