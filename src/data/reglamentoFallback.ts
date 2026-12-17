/** Texto oficial del reglamento (espejo de backend/app/data/reglamento.md) */
import { ReglamentoSection } from '@/lib/types';

export const REGLAMENTO_FALLBACK: ReglamentoSection[] = [
  {
    id: 'carne',
    titulo: 'Carné',
    icon: 'badge',
    texto:
      'Para llevar libros a casa necesitas el carné de la red. Es gratuito y se tramita en cualquier sede con un documento de identidad. Los menores de 18 años lo tramitan con la autorización de un acudiente.',
  },
  {
    id: 'prestamo',
    titulo: 'Préstamos',
    icon: 'book',
    texto:
      'Puedes tener hasta 3 libros prestados al mismo tiempo.\n- Cada préstamo dura 15 días calendario.\n- Puedes devolver los libros en cualquier sede de la red, no solo en la que te los prestó.',
  },
  {
    id: 'renovacion',
    titulo: 'Renovación',
    icon: 'refresh',
    texto:
      'Puedes renovar cada préstamo una sola vez, por 15 días más, siempre que nadie haya reservado el libro. La renovación se hace en el mostrador de cualquier sede o por teléfono, antes de que venza el préstamo.',
  },
  {
    id: 'reservas',
    titulo: 'Reservas',
    icon: 'bookmark',
    texto:
      'Si todos los ejemplares de un libro están prestados, puedes reservarlo. Te avisamos cuando alguno vuelva y te lo guardamos 3 días en la sede que elijas.',
  },
  {
    id: 'retrasos_multas',
    titulo: 'Retrasos y Multas',
    icon: 'alert',
    texto:
      '- Cada día de retraso genera una multa de 1.000 pesos por libro.\n- Mientras tengas una multa pendiente, no puedes sacar más libros.\n- Con más de 30 días de retraso, el carné queda suspendido hasta que devuelvas el libro y pagues la multa.',
  },
  {
    id: 'dano_perdida',
    titulo: 'Daño y pérdidas',
    icon: 'shield',
    texto:
      'Si pierdes o dañas un libro, debes reponerlo con un ejemplar igual o pagar su valor comercial.',
  },
  {
    id: 'horarios',
    titulo: 'Horarios',
    icon: 'clock',
    texto:
      'Cada sede tiene su propio horario de atención. Todas las sedes cierran los días festivos.',
  },
];