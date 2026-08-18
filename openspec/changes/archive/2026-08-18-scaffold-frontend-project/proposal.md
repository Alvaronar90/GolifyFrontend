## Why

El repositorio frontend solo tiene la carpeta `openspec/` — no existe todavía ningún proyecto React
Native. Antes de poder construir cualquier pantalla que consuma un contrato ya archivado en backend
(empezando por `add-identity-auth`, login/registro) hace falta el andamiaje base: proyecto Expo +
TypeScript, navegación, librería de componentes UI, manejo de estado, cliente HTTP con manejo de
JWT, y la estructura de carpetas por dominio ya definida en `openspec/project.md`. Decisiones
técnicas confirmadas explícitamente con el usuario (2026-08-18): Expo (managed workflow), React
Native Paper (UI) y Zustand + TanStack Query (estado/datos del servidor).

## What Changes

- Proyecto Expo + TypeScript (`create-expo-app`, template TypeScript), con estructura modular por
  dominio bajo `src/` — un directorio por capability de backend (`identity`, `players`, `courts`,
  `bookings`, `matches`, `invitations`, `teams`, `tournaments`, `subscriptions`, `notifications`),
  cada uno vacío o con un marcador mínimo. Sin pantallas de negocio ni llamadas reales a la API
  todavía — eso corresponde a cada capability futura.
- React Navigation: stack de autenticación (login/registro, placeholders) + bottom tabs para el
  shell principal una vez autenticado, mapeado a los módulos esperados de `project.md` — solo el
  esqueleto de navegación, sin lógica de negocio.
- React Native Paper: tema base (paleta de colores, tipografía, modo claro/oscuro) — Material
  Design 3, elegido explícitamente por su accesibilidad de fábrica y curva de aprendizaje baja,
  para cumplir el requisito de "intuitivo, moderno, orientado a todo público".
- Zustand: store de sesión (access/refresh token, usuario autenticado, rol), persistido con
  `expo-secure-store` — nunca `AsyncStorage` plano para tokens.
- TanStack Query: cliente configurado con manejo centralizado de estados de carga/error/reintento
  (regla ya fijada en `config.yaml` de este repo: todo requirement que dependa de una llamada a la
  API debe cubrir explícitamente esos tres estados).
- Cliente HTTP base (`fetch` envuelto) apuntando a la URL del backend por variable de entorno
  (`EXPO_PUBLIC_API_URL`), con interceptor de refresh automático en `401` — mismo patrón de
  access-token-corto + refresh-token que ya implementa `identity` en backend.
- ESLint + Prettier, y Jest + React Native Testing Library (smoke test) configurados.

**Fuera de alcance (explícito):** ninguna pantalla de negocio real, ningún formulario funcional,
ninguna llamada real al backend. El primer change que sí construye algo consumible por el usuario es
`add-identity-auth` (mismo change-id que su contraparte ya archivada en backend), una vez este
scaffold esté en pie.

## Capabilities

### New Capabilities
_Ninguna._ Scaffolding puro — sin comportamiento observable del sistema (sin pantallas funcionales
ni llamadas a la API). Ver `.openspec.yaml` (`skip_specs: true`).

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

N/A — scaffolding puro. El cliente HTTP queda configurado (URL base, manejo de tokens, interceptor
de refresh) pero sin ningún endpoint real invocado todavía; cada capability futura cita su propio
`## Contrato de API` del `design.md` archivado en backend para el change-id correspondiente.

## Impact

- **Código**: crea el proyecto Expo completo (`app.json`, `package.json`, `tsconfig.json`, `src/`)
  donde antes solo existía `openspec/`.
- **Dependencias**: `expo`, `@react-navigation/*`, `react-native-paper`, `zustand`,
  `@tanstack/react-query`, `expo-secure-store`, ESLint/Prettier, Jest + React Native Testing
  Library.
- **Decisiones técnicas confirmadas con el usuario (2026-08-18):** Expo managed workflow (vs. bare
  React Native CLI), React Native Paper (vs. Tamagui/NativeWind), Zustand + TanStack Query (vs.
  Redux Toolkit + RTK Query).
- Sin cambios en backend.
