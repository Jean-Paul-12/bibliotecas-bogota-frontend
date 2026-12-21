# BibliotecasBot — Frontend

Interfaz web del asistente **Biblio** para la Red de Bibliotecas Públicas de Bogotá. Chat conversacional con estética editorial de biblioteca (papel crema, tinta, terracota), fichas de libros que se voltean, mapa de sedes y panel de reservas.

> Backend: [bibliotecas-bogota-backend](https://github.com/Jean-Paul-12/bibliotecas-bogota-backend)

## Funcionalidades

| Área | Detalle |
|---|---|
| **Onboarding** | Intro animada, ingreso por correo (login o registro) y tutorial para usuarios nuevos / saludo con el último libro para quienes regresan |
| **Habeas Data (Ley 1581/2012)** | Casilla obligatoria + enlace «Ver más» con la política completa en un modal accesible. Sin aceptar no se puede continuar |
| **Chat** | Historial de conversaciones (renombrar / eliminar), respuestas enriquecidas según la intención, chips de seguimiento, entrada por voz (Web Speech API, `es-CO`) |
| **Fichas de libros** | Tarjetas que se voltean (clic o Enter/Espacio): portada con color por género; reverso con sinopsis y acciones (disponibilidad, reservar, parecidos) |
| **Mapa de sedes** | react-leaflet con tiles Esri (calles / satélite), pines verde (hay ejemplar) y terracota (sin ejemplar), «Usar mi ubicación» y enlace a Google Maps |
| **Disponibilidad** | Cada sede con ejemplar libre es un botón: al tocarla se envía la elección al agente, sin escribir el nombre |
| **Reservas** | Confirmación con recogida hoy o en una fecha; aviso si esa fecha ya está reservada, o si hay que aceptar devolver antes |
| **Mi Estantería** | Estado, fecha de recogida, fecha de devolución, reagendar, y simulación de recogida y devolución |
| **Calendario** | Recordatorios de «Recoger» y «Devolver» en Google Calendar o archivo `.ics` (Apple / Outlook) |
| **Avisos** | Icono de notificaciones con un punto cuando hay un aviso nuevo: reserva por recoger y préstamo por devolver |
| **Pasaporte Lector** | Insignias obtenidas y pendientes, sedes visitadas |
| **Test «¿Qué leo hoy?»** | 3 preguntas (ánimo, tiempo, tema) que se convierten en una consulta al agente (`/quiz`) |
| **Reglamento** | Panel con las secciones completas del reglamento |
| **Extras** | Modo claro/oscuro, sonidos de biblioteca sintetizados (Web Audio, sin archivos), respeto de `prefers-reduced-motion` |

### Estados en Mi Estantería

| Estado | Etiqueta | Acción disponible |
|---|---|---|
| `reservada` | Reservado (por recoger, 3 días) | Simular recogida · Cancelar · Agregar recordatorio |
| `en_prestamo` | En posesión (15 días) | Simular devolución · Agregar recordatorio |
| `devuelta` | Devuelto | — |
| `cancelada` / `vencida` | Cancelado / Vencido | — |

## Stack

React 18 · TypeScript · Vite 6 · Tailwind CSS 3 (tokens editoriales) · Framer Motion · react-leaflet · TanStack Query · Zustand (sesión persistida) · react-hook-form + zod · axios.

---

## Puesta en marcha local

### Requisitos
- Node.js 20 o superior (probado con 22)
- El [backend](https://github.com/Jean-Paul-12/bibliotecas-bogota-backend) corriendo (por defecto en `http://localhost:8000`)

### Pasos

```bash
cd frontend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev
```

La app queda en **http://localhost:5173**.

> Si `npm install` falla con `UNABLE_TO_VERIFY_LEAF_SIGNATURE` (red corporativa con proxy TLS), usa `npm install --strict-ssl=false`.

### Levantar frontend + backend juntos

En dos terminales:

```bash
# Terminal 1 — backend
cd backend
.venv\Scripts\Activate.ps1          # (macOS/Linux: source .venv/bin/activate)
uvicorn app.main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm run dev
```

Abre http://localhost:5173, regístrate (o ingresa con tu correo) y escribe, por ejemplo: «Muéstrame libros de García Márquez» y luego «reserva el primero».

## Variables de entorno

| Variable | Default | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | URL del backend, **sin `/` final**. En producción: la URL de Render. |

Solo variables con prefijo `VITE_` llegan al navegador. **Nunca** pongas claves secretas aquí.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con HMR (puerto 5173) |
| `npm run build` | Chequeo de tipos (`tsc -b`) + build de producción en `dist/` |
| `npm run preview` | Sirve el build de `dist/` localmente |
| `npm run type-check` | Solo TypeScript |
| `npm run lint` | ESLint |

## Rutas de la app

| Ruta | Pantalla | Protegida |
|---|---|:-:|
| `/` | Onboarding (intro, login/registro, Habeas Data) | — |
| `/chat` | Chat con Biblio, mapa, Mi Estantería, Pasaporte | ✓ |
| `/quiz` | Test «¿Qué leo hoy?» | ✓ |

## Sesión

Tras el login/registro se guarda en `localStorage` (`bibliotecas-session`) el correo y el `userId`. Un interceptor de axios los envía como headers `X-User-Email` y `X-User-Id` en cada petición. Si el backend responde `401`, se limpia la sesión y se vuelve a `/`.

> Es un esquema simple pensado para la prueba técnica (sin contraseña). Ver la nota de seguridad en el README del backend.

## Estructura

```
src/
  App.tsx, main.tsx
  features/
    onboarding/     # Intro, login/registro, modal Habeas Data
    chat/           # ChatPage, MessageRenderer, voz, historial
    map/            # LibraryMap (react-leaflet)
    sedes/          # Fichas de sedes (dirección y horarios)
    reglamento/     # Panel del reglamento
    shelf/          # Mi Estantería + botones de calendario
    passport/       # Pasaporte Lector
    quiz/           # ¿Qué leo hoy?
  components/ui/    # BookCard (flip), ThinkingBook
  hooks/            # useTheme, useLibrarySound
  lib/              # api.ts, types.ts, calendar.ts, utils.ts
  store/            # sessionStore (Zustand)
  styles/           # globals.css
```

## Despliegue en Vercel

1. Importar este repositorio en [vercel.com](https://vercel.com) (Framework: **Vite**).
2. Build Command: `npm run build` · Output Directory: `dist`.
3. Variable de entorno: `VITE_API_URL` = URL del backend en Render.
4. En el backend, añade la URL de Vercel a `CORS_ORIGINS`.

`vercel.json` ya incluye el rewrite de SPA, headers de seguridad y caché inmutable para `/assets/`.

## Decisiones de diseño

- **Editorial, no «look IA»**: fondo papel crema `#F3EEE4`, tinta `#1C1A17`, terracota `#B5562F`, verde `#3A6B4C`. Sin glassmorphism ni gradientes morados.
- **Tipografía**: Fraunces (títulos y respuestas), Inter Tight (interfaz), JetBrains Mono (metadatos).
- **Fichas bibliográficas** con lomo de color por género.
- La interfaz no usa emojis decorativos; solo aparecen en el texto que redacta el asistente.
- **Accesibilidad**: modales con foco atrapado y cierre con Escape, fichas operables con teclado, animaciones reducidas con `prefers-reduced-motion`.
- **Seguridad**: el texto del asistente se renderiza sin `dangerouslySetInnerHTML`.

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| Pantalla de login y nada responde | ¿Backend arriba? Prueba http://localhost:8000/health |
| Error de CORS | Agrega `http://localhost:5173` a `CORS_ORIGINS` del backend y reinícialo |
| «Failed to fetch» tras desplegar | `VITE_API_URL` apunta a localhost o falta; se define **en build time**, redepliega |
| El micrófono no aparece | Web Speech API no existe en Firefox; usa Chrome o Edge |
| No se ve el mapa | Los tiles de Esri requieren internet; revisa bloqueadores de contenido |
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE` en `npm install` | `npm install --strict-ssl=false` |
