# Proyecto: Plataforma Deportiva — Frontend

## Rol de este repositorio

App móvil en React Native + TypeScript. Consumidora de la API del backend
(Java Spring Boot). Cubre: registro/autenticación, perfiles, reservas de
cancha, invitaciones, equipos, encuentros, torneos y notificaciones.

Repo hermano: **plataforma-deportiva-backend** —
<F:\Golify\BackendGolify>. El backend es la fuente de verdad del
contrato de API y del modelo de datos — este repo nunca decide el contrato,
solo lo consume.

## Stack técnico

- React Native, TypeScript
- Arquitectura modular, componentes reutilizables
- Manejo de estado escalable (definir: Redux Toolkit / Zustand / Context —
  pendiente de decisión del equipo)
- Diseño orientado a experiencia móvil

## Reglas de coordinación con el backend

- El backend se propone, implementa y archiva **primero** para cualquier
  capability nueva — este repo consume contratos ya definidos, no al revés.
- Usar el **mismo change-id** (kebab-case) que el backend cuando un feature
  cruza ambos repos, para trazabilidad manual.
- Antes de un `/opsx:propose` que dependa de un endpoint nuevo/modificado,
  pegar como contexto la sección `## Contrato de API` del `design.md` ya
  archivado en el backend para ese change-id.

## Módulos / pantallas esperadas (mapeadas a capabilities del backend)

`bookings` · `courts` · `matches` · `invitations` · `teams` · `tournaments` ·
`subscriptions` · `notifications`

## Decisiones de negocio ya confirmadas (relevantes para UI)

- **Reserva Informal vs Protegida:** la UI debe comunicar claramente el
  riesgo de la modalidad Informal (puede perder el cupo) frente a la
  seguridad de la Protegida (requiere subir comprobante de pago externo
  dentro de una ventana de tiempo).
- **Reserva desplazada:** debe mostrarse como un estado distinto a
  "cancelada" — con notificación push explicando el desplazamiento.
- **Cancelación:** gratuita hasta 2 horas antes del partido; la UI debe
  mostrar esa ventana claramente antes de que el usuario cancele.
- **Asistencia:** ventana de 24h post-partido donde el jugador debe confirmar
  si asistió — necesita una pantalla/notificación específica para esto.
- **Suscripción vencida (equipos/torneos/encuentros):** un Jugador Premium
  que baja de plan ve sus equipos ocultos de búsquedas y sus
  torneos/encuentros en estado "Suspendido" (visibles, sin poder administrar)
  hasta reactivar.
- **Notificaciones:** solo push por eventos relevantes — no hay pantallas de
  "actividad en vivo" ni WebSocket.

## Convenciones de código

<!-- Completar cuando el equipo las defina: naming, estructura de carpetas
     exacta, convenciones de testing, manejo de estilos, etc. -->
