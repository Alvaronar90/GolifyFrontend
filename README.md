# Golify — Frontend

App móvil en React Native (Expo) + TypeScript. Consume la API del backend
(`F:\Golify\BackendGolify`, Java Spring Boot) — el backend es la fuente de verdad del
contrato de API; este repo nunca lo decide, solo lo consume.

Ver `openspec/project.md` para el detalle completo de módulos, decisiones de negocio y
convenciones de coordinación con el backend.

## Stack

- Expo (managed workflow) + TypeScript
- Navegación: React Navigation (stack de auth + bottom tabs)
- UI: React Native Paper (Material Design 3)
- Estado de sesión: Zustand (tokens en `expo-secure-store`, nunca `AsyncStorage` plano)
- Datos del servidor: TanStack Query, sobre un cliente HTTP propio (`src/shared/api/httpClient.ts`)
  con refresh automático de JWT en `401`

## Requisitos

- Node.js 20+ y npm
- Backend corriendo localmente (`F:\Golify\BackendGolify`, puerto `8080` por defecto) — ver el
  README de ese repo para levantarlo
- Para probar en un dispositivo/simulador: la app Expo Go (Android/iOS), o Android Studio / Xcode
  para un emulador

## Levantar el proyecto

```bash
npm install
cp .env.example .env   # ajustar EXPO_PUBLIC_API_URL si el backend no corre en localhost:8080
npx expo start
```

Escanear el QR con Expo Go, o presionar `a`/`i`/`w` en la terminal para abrir en un
emulador Android/iOS o en el navegador (web no está soportado todavía — ver
`openspec/changes/archive/scaffold-frontend-project`).

## Scripts

- `npm start` — levanta el bundler de Expo (Metro)
- `npm run lint` — ESLint
- `npm run format` / `npm run format:check` — Prettier
- `npm test` — Jest (preset `jest-expo`) + React Native Testing Library

## Estructura

```
src/
  identity/        pantallas de auth
  players/          (placeholders, un módulo por capability del backend)
  courts/
  bookings/
  matches/
  invitations/
  teams/
  tournaments/
  subscriptions/
  notifications/
  shared/
    api/            cliente HTTP, cliente de TanStack Query
    theme/           tema de React Native Paper
    session/         store de sesión (Zustand)
    navigation/      shell de navegación raíz
    components/      componentes reutilizables entre módulos
```

Cada capability nueva de frontend se propone con OpenSpec (`openspec new change`) usando el mismo
change-id que su contraparte ya archivada en el backend — ver `openspec/config.yaml`.
