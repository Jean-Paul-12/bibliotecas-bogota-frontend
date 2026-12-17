# BibliotecasBot — Frontend

Interfaz conversacional de estética editorial para la Red de Bibliotecas Públicas de Bogotá.

## Stack

- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS v3** con tokens editoriales personalizados
- **Framer Motion** para animaciones
- **react-leaflet** con tiles CARTO (sin API key)
- **TanStack Query** para estado del servidor
- **Zustand** para sesión
- **react-hook-form** + **zod** para formularios

## Estructura

```
src/
  features/
    onboarding/     # Intro animada, registro, Habeas Data modal
    chat/           # ChatPage, MessageRenderer, useVoiceInput
    map/            # LibraryMap (react-leaflet)
    shelf/          # Panel Mi Estantería
    passport/       # Panel Pasaporte Lector
    quiz/           # Test lector ¿Qué leo hoy?
  components/ui/    # BookCard (flip), componentes compartidos
  lib/              # types.ts, api.ts, utils.ts
  store/            # sessionStore (Zustand)
  styles/           # globals.css (tokens Tailwind)
```

## Iniciar en desarrollo

```bash
cp .env.example .env
# Editar: VITE_API_URL=http://localhost:8000
npm install
npm run dev
```

## Build de producción

```bash
npm run build
# Output en: dist/
```

## Decisiones de diseño

- **Sin emojis en el diseño principal** — estética de imprenta/editorial.
- **Fondo papel crema** (#F3EEE4), **tinta casi negra** (#1C1A17), **terracota** (#B5562F).
- **Fraunces** para títulos y respuestas del agente (serif de display).
- **Inter Tight** para UI.
- **Sin glassmorphism ni gradientes morados** — el diseño no "parece hecho por IA".
- **Fichas de catálogo bibliográfico** con lomo de color por género.
- **Chips de seguimiento contextual** para guiar la conversación.
