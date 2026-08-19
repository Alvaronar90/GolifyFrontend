## Why

Ocho capabilities ya publican eventos de dominio pensados para generar notificaciones
(invitaciones, cancelaciones de encuentro/equipo/torneo, cambios de suscripción, cancelaciones y
comprobantes de reserva), pero hoy no existe ninguna forma de que el usuario se entere de ellos
dentro de la app. El backend ya cerró `add-notifications-core`: genera y persiste la notificación
por cada evento y expone una bandeja in-app. Este change conecta esa bandeja al frontend.

## What Changes

- Ícono de campana en el header (IA ya acordada desde `add-players-core`, no una tab nueva) que abre
  la bandeja de notificaciones, con un indicador de no leídas.
- Pantalla de bandeja (`GET /notifications?leida=&cursor=`, filtro opcional por no leídas, paginada
  por cursor con "cargar más"), cada ítem con su mensaje ya renderizado por el backend, fecha, y
  estado de lectura.
- Marcar una notificación como leída al abrirla (`POST /notifications/{id}/read`); marcar todas
  visibles como leídas es opcional y queda fuera de alcance (el backend no expone un endpoint de
  "marcar todas").
- Deep-link por tipo de notificación: cada uno de los 12 `tipo` posibles navega, cuando el tipo lo
  permite, a la pantalla existente correspondiente usando `referenciaId` (p. ej.
  `INVITACION_RECIBIDA` → bandeja de invitaciones, `ENCUENTRO_CANCELADO` → detalle del encuentro,
  `TORNEO_CANCELADO` → detalle del torneo). Ver design.md para el mapeo completo y sus límites.
- Registro del token de dispositivo al iniciar sesión (`POST /notifications/devices`) y baja al
  cerrar sesión (`DELETE /notifications/devices/{token}`) — **el push real no llega al dispositivo
  en esta fase** (adaptador simulado solo en el backend, y este proyecto todavía no tiene un
  proyecto EAS vinculado para pedir un token de Expo push real). Ver design.md para cómo se maneja
  esa limitación sin bloquear el login.

## Capabilities

### New Capabilities
- `notifications`: bandeja in-app de notificaciones generadas por eventos de otras capabilities,
  marcado de lectura, y registro/baja de dispositivo para push (push real diferido).

### Modified Capabilities
(ninguna)

## Impact

- Nuevo módulo `src/notifications/` (api, hooks, `NotificationsInboxScreen`).
- `src/shared/navigation/MainTabs.tsx` (o el header compartido): ícono de campana con badge de no
  leídas.
- `src/identity/hooks/useLogin.ts` y `useLogout.ts`: registro/baja de dispositivo best-effort.
- `src/shared/session/sessionStore.ts` (`hidratar`): intento de registro de dispositivo cuando la
  app arranca con una sesión ya activa (usuario que no acaba de loguearse en este arranque).

## Contrato de Backend consumido

Change-id de origen: `add-notifications-core` (backend, archivado en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-08-17-add-notifications-core`), design.md
`## Contrato de API`:

- `POST /notifications/devices` — body `{token: string, plataforma: "IOS"|"ANDROID"}`. 201 con
  `{id, usuarioId, token, plataforma, creadoEn, actualizadoEn}`. 400 datos inválidos. Upsert por
  `token` (reasigna al usuario actual si ya existía).
- `DELETE /notifications/devices/{token}` — 200 `{ok: true}`. 403 el token pertenece a otro
  usuario · 404 no encontrado.
- `GET /notifications?leida=&cursor=&limit=` — 200 `{items: Notificacion[], nextCursor:
  string|null}`, solo del usuario autenticado, ordenadas de más reciente a más antigua. Campos de
  `Notificacion` (deducidos de la migración `V10__notifications_init.sql`, mismo criterio
  camelCase que el resto del API): `id, usuarioId, tipo, mensaje, referenciaId, leida, creadoEn`.
  `tipo` es uno de: `INVITACION_RECIBIDA, INVITACION_ACEPTADA, INVITACION_RECHAZADA,
  ENCUENTRO_CANCELADO, EQUIPO_DISUELTO, TORNEO_CANCELADO, SUSCRIPCION_ACTIVADA,
  SUSCRIPCION_VENCIDA, RESERVA_CANCELADA, RESERVA_DESPLAZADA, COMPROBANTE_CONFIRMADO,
  COMPROBANTE_RECHAZADO`. `referenciaId` es nullable (algunas notificaciones, ej. de suscripción,
  no tienen un objetivo navegable).
- `POST /notifications/{id}/read` — 200 con la notificación actualizada (`leida: true`), idempotente
  si ya estaba leída. 403 no es el destinatario · 404 no existe.

Nota: el backend documenta el shape exacto de `Notificacion` solo a nivel de columnas de base de
datos (`notificacion`: `usuario_id, tipo, mensaje, referencia_id, leida, creado_en`), no a nivel de
DTO explícito — se asume la misma convención camelCase que el resto del API (confirmada en todos
los DTOs existentes de este backend), pero si `GET /notifications` en producción devuelve nombres
distintos, esto se corrige sin cambio de alcance.
