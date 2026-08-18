# Arquitectura Base — Plataforma Deportiva
### Documento de referencia técnica para desarrollo con SDD / OpenSpec

---

## 0. Alcance de este documento

Este documento define la arquitectura óptima para soportar miles de usuarios concurrentes,
resolviendo específicamente los problemas críticos de **doble reserva** y **cancelaciones en
cascada**, junto con el modelo de datos, seguridad y estrategia de escalabilidad.

No define aún los "Requirements" formales de OpenSpec (eso se hace por capability), pero está
estructurado para que cada sección se traduzca directamente en una o varias `capabilities`
(`bookings`, `matches`, `teams`, `tournaments`, `invitations`, `subscriptions`).

---

## 1. Decisión arquitectónica principal: Monolito Modular

**Decisión:** Monolito modular (modular monolith) sobre Spring Boot, organizado por dominios
(bounded contexts), NO microservicios desde el día 1.

**Justificación:**

| Factor | Con miles de usuarios | Con microservicios desde el inicio |
|---|---|---|
| Complejidad operativa | Baja-media, un solo deploy | Alta: orquestación, service discovery, tracing distribuido |
| Consistencia transaccional | Transacciones ACID nativas de Postgres | Requiere sagas / eventos compensatorios (mucho más difícil para reservas) |
| Velocidad de desarrollo | Alta | Se ralentiza con equipos pequeños |
| Escalabilidad horizontal | Se logra igual (instancias stateless detrás de un load balancer) | No aporta ventaja real hasta escala mucho mayor |

El punto clave: **la doble reserva se resuelve mejor con transacciones ACID en una sola base de
datos**. Partir el dominio en microservicios prematuramente obliga a resolver consistencia
distribuida (sagas, compensaciones) para un problema que Postgres resuelve nativamente con
constraints. Se diseña el monolito con **fronteras de dominio estrictas** (paquetes separados,
sin acceso cruzado a repositorios de otros dominios) para poder extraer servicios en el futuro
sin reescritura completa.

**Dominios (módulos) propuestos:**

```
identity/        -> Usuario, autenticación, roles
players/          -> PerfilJugador, preferencias
subscriptions/    -> Plan, Suscripcion, pagos
courts/           -> Cancha, DueñoCancha, Horario, Disponibilidad
bookings/         -> Reserva (el módulo más sensible a concurrencia)
matches/          -> Encuentro, Partido
invitations/      -> Invitacion (módulo transversal, referenciado por matches/teams/tournaments)
teams/            -> Equipo, MiembroEquipo
tournaments/      -> Torneo, Resultado, Estadistica
notifications/    -> Envío push/email, plantillas
```

Cada módulo expone una interfaz pública (services/facades) y oculta sus repositorios/entidades
internas — comunicación entre módulos vía esos servicios o vía eventos internos de dominio
(`ApplicationEventPublisher` de Spring), nunca accediendo directo a tablas de otro módulo.

---

## 2. Diagrama de componentes de alto nivel

```
┌─────────────────┐
│  App Móvil       │  React Native + TypeScript
│  (iOS / Android)  │
└────────┬─────────┘
         │ HTTPS/REST (+ WebSocket opcional para notif. en vivo)
         ▼
┌─────────────────────────┐
│   API Gateway / LB        │  Rate limiting, TLS termination
└────────┬─────────────────┘
         ▼
┌───────────────────────────────────────────┐
│   Backend Spring Boot (N instancias)        │
│   - Stateless (JWT, sin sesión en servidor)  │
│   - Módulos de dominio (ver sección 1)       │
└───┬──────────────┬──────────────┬──────────┘
    │              │              │
    ▼              ▼              ▼
┌─────────┐   ┌──────────┐   ┌─────────────────┐
│PostgreSQL│   │  Redis    │   │ Cola de mensajes │
│(primary +│   │(cache +   │   │ (RabbitMQ / SQS) │
│ réplicas │   │ locks TTL)│   │ notif. async      │
│ lectura) │   │           │   └────────┬─────────┘
└─────────┘   └──────────┘            ▼
                                ┌──────────────────┐
┌─────────────┐                │ Push (FCM/APNs)   │
│ Object Storage│                │ Email             │
│ (S3-compatible)│               └──────────────────┘
│ fotos/escudos │
└─────────────┘
```

---

## 3. Problema crítico #1: Doble reserva de cancha

**Decisión confirmada:** no se usa pasarela de pago propia en esta fase. El pago se hace por
fuera de la app (Nequi, transferencia, cuenta del dueño) y el sistema solo registra
comprobantes/confirmaciones. Esto define **dos modalidades de reserva**, con distinta prioridad
sobre el mismo horario:

| | Modalidad 1 — Informal | Modalidad 2 — Protegida |
|---|---|---|
| Qué hace | Aparta el cupo, pago presencial el día del partido | Aparta el cupo de forma exclusiva por una ventana de tiempo configurable |
| Riesgo para el jugador | Puede perder el cupo si otro usuario hace una reserva Modalidad 2 y confirma el pago primero | Ninguno mientras esté dentro de la ventana y el dueño confirme el pago |
| Acción del jugador | Ninguna acción adicional | Debe subir comprobante de pago externo (transferencia, Nequi, etc.) dentro de la ventana |
| Acción del dueño | Ninguna hasta el día del partido | Debe confirmar el pago manualmente para que la reserva quede `CONFIRMADA` |

Este es un caso de **prioridad de reservas**, no solo de solapamiento — la Modalidad 2 puede
**desplazar** a una Modalidad 1 existente para el mismo horario. Se resuelve en capas:

### Capa 1 — Constraint a nivel de base de datos (previene solapamientos "duros")

Se sigue usando una **EXCLUSION CONSTRAINT** con `btree_gist` para que nunca coexistan dos
reservas activas del mismo tipo de prioridad para el mismo horario:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE reserva (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cancha_id       UUID NOT NULL REFERENCES cancha(id),
    usuario_id      UUID NOT NULL REFERENCES usuario(id),
    fecha           DATE NOT NULL,
    rango_horario   TSRANGE NOT NULL,  -- ej: ['2026-08-05 18:00','2026-08-05 19:00')
    modalidad       VARCHAR(20) NOT NULL,  -- 'INFORMAL' | 'PROTEGIDA'
    estado          VARCHAR(30) NOT NULL DEFAULT 'ACTIVA',
    ventana_pago_hasta TIMESTAMPTZ,        -- solo aplica a modalidad PROTEGIDA
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),

    EXCLUDE USING gist (
        cancha_id WITH =,
        rango_horario WITH &&
    ) WHERE (estado = 'ACTIVA')
);
```

Con esta constraint, en cualquier momento **solo puede existir una reserva `ACTIVA`** por
horario/cancha, sin importar la modalidad — lo cual es correcto: la constraint garantiza
integridad, y la *decisión de negocio* de quién se queda con el cupo (desplazamiento) se maneja
en la capa de servicio, no en la base de datos.

### Capa 2 — Lógica de desplazamiento (regla de negocio)

Cuando llega una solicitud de reserva **Modalidad 2** para un horario ya ocupado por una reserva
**Modalidad 1** existente:

1. En una única transacción: se cambia el estado de la reserva Informal a
   `CANCELADA_POR_DESPLAZAMIENTO` (deja de estar `ACTIVA`, libera la constraint) y se inserta la
   nueva reserva `PROTEGIDA` con `estado = ACTIVA` y `ventana_pago_hasta` calculada.
2. Se dispara evento `ReservaDesplazada` → notificación push obligatoria al usuario desplazado.
3. Si el horario ya está ocupado por otra reserva `PROTEGIDA` o `CONFIRMADA`, se rechaza con
   conflicto (409) — la Modalidad 2 no puede desplazar a otra Modalidad 2.

Si la reserva **Modalidad 2** no recibe confirmación de pago dentro de `ventana_pago_hasta`, un
job programado la pasa a `EXPIRADA`, liberando el horario para nuevas reservas.

**Decisión confirmada:** la ventana de pago **no** es configurable por dueño ni por jugador — es
un **valor global de plataforma** (ej. `configuracion_global.ventana_pago_protegida_minutos`),
contado desde el instante en que se crea la reserva (`creado_en + ventana_pago_protegida_minutos`).
El valor exacto en minutos/horas queda como parámetro de configuración a definir en fase de
implementación, no en este documento.

### Capa 3 — Confirmación de pago (Modalidad 2)

- Nueva entidad `ComprobantePago`: el jugador sube referencia/captura de la transferencia.
- El dueño de cancha revisa y confirma manualmente desde su panel → la reserva pasa de
  `ACTIVA` (protegida, pago pendiente) a `CONFIRMADA`.
- Si el dueño rechaza el comprobante, se notifica al jugador y la ventana sigue corriendo (puede
  reintentar) o expira si se acaba el tiempo.

### Capa 4 — Idempotencia en el endpoint de creación

El cliente móvil puede reintentar por mala señal de red. El endpoint `POST /reservas` debe
aceptar un header `Idempotency-Key` (UUID generado por el cliente) para evitar reservas
duplicadas por doble tap o reintentos automáticos.

**Resultado:** la Capa 1 (exclusion constraint) sigue siendo la garantía de que nunca hay dos
reservas activas simultáneas para el mismo horario; las Capas 2-4 implementan las reglas de
negocio específicas del modelo sin pasarela de pago propia.

---

## 4. Problema crítico #2: Cancelaciones

Hay que distinguir **tres tipos de cancelación**, cada una con efectos distintos:

### 4.1 Cancelación de una reserva individual (jugador cancela)
- Cambia estado a `CANCELADA_POR_JUGADOR`.
- Libera el rango horario inmediatamente (la exclusion constraint ya no bloquea ese slot porque
  el `WHERE` solo aplica a estados `PENDIENTE`/`CONFIRMADA`).
- Dispara evento `ReservaCancelada` → notifica a jugadores del encuentro asociado si existía.
- Aplica política de cancelación (ver 4.4).

### 4.2 Cancelación de un encuentro/partido (organizador cancela)
- No libera la cancha automáticamente si la reserva la hizo el mismo organizador — depende de
  si se pregunta explícitamente si también cancela la reserva de cancha.
- Notifica a todos los jugadores confirmados e invitados pendientes.
- Cambia estado de invitaciones asociadas a `CANCELADA`.

### 4.3 Cancelación/inhabilitación de una cancha completa (dueño cierra o suspende)
Es el caso más delicado: afecta a **N reservas futuras de N usuarios distintos**.
- No se permite borrar la cancha si tiene reservas futuras `CONFIRMADA` sin resolver primero.
- Flujo recomendado:
  1. Dueño marca cancha como `INACTIVA` o define ventana de mantenimiento.
  2. Job/proceso identifica todas las reservas futuras afectadas.
  3. Por cada una: notificación obligatoria + opción de reembolso si hubo pago (política del
     dueño/plataforma) + posible sugerencia de cancha alternativa.
  4. Se usa un **outbox pattern**: el cambio de estado y el registro de "notificación pendiente"
     se guardan en la misma transacción, y un proceso asíncrono garantiza el envío — así no se
     pierde una notificación si el servicio de push falla justo después del commit.

### 4.4 Estados de una reserva (máquina de estados)

```
                    ┌── Modalidad INFORMAL ──┐
                    │                          │
                 ACTIVA ──(desplazada por Modalidad 2)──> CANCELADA_POR_DESPLAZAMIENTO
                    │
                    ├──(jugador cancela)────────────────> CANCELADA_POR_JUGADOR
                    ├──(dueño cancela cancha)───────────> CANCELADA_POR_DUEÑO
                    └──(fecha pasa)──────────────────────> COMPLETADA ──> (flujo de asistencia, sección 5.4)

                    ┌── Modalidad PROTEGIDA ──┐
                    │                           │
                 ACTIVA (pago pendiente)
                    │
                    ├──(comprobante confirmado por dueño)──> CONFIRMADA ──(fecha pasa)──> COMPLETADA
                    ├──(vence ventana_pago_hasta sin confirmar)──> EXPIRADA
                    ├──(jugador cancela)────────────────────> CANCELADA_POR_JUGADOR
                    └──(dueño cancela cancha)───────────────> CANCELADA_POR_DUEÑO
```

**Política de cancelación — decisión confirmada:** es **GLOBAL**, igual para todos los dueños de
cancha (no configurable por dueño). Valor confirmado: **cancelación gratuita hasta 2 horas antes
del partido**; después de esa ventana aplica penalización (el porcentaje/mecanismo exacto de
penalización queda pendiente de definir, ya que no hay pasarela de pago propia — probablemente se
traduzca en afectación a la `CalificacionAsistencia`/reputación más que en un cobro monetario).
Se modela como valores de configuración de plataforma (tabla `configuracion_global` o constantes
versionadas), **no** como una tabla de "política de cancelación por cancha".

---

## 5. Modelo de datos

### 5.1 Entidades principales y relaciones

```
Usuario (1) ──── (1) PerfilJugador
Usuario (1) ──── (0..N) Suscripcion ──── (N) Plan
Usuario (1) ──── (0..1) DueñoCancha
DueñoCancha (1) ──── (0..N) Cancha
Cancha (1) ──── (0..N) HorarioDisponible
Cancha (1) ──── (0..N) Reserva
Reserva (0..1) ──── (0..1) Encuentro          -- una reserva puede originar un encuentro
Reserva (0..N) ──── (0..N) ComprobantePago     -- solo modalidad PROTEGIDA
Encuentro (1) ──── (0..N) Invitacion
Encuentro (1) ──── (0..N) ParticipacionJugador -- confirmados
Encuentro (1) ──── (0..N) RegistroAsistencia   -- confirmación de asistencia post-partido
Usuario (1) ──── (0..N) RegistroAsistencia
Usuario (1) ──── (1) CalificacionAsistencia    -- agregado/reputación
Equipo (1) ──── (1) CalificacionAsistencia     -- agregado/reputación del equipo
Equipo (1) ──── (0..N) MiembroEquipo ──── (N) Usuario
Equipo (0..N) ──── (0..N) Torneo (vía InscripcionTorneo)
Torneo (1) ──── (0..N) Partido
Partido (1) ──── (0..1) Resultado
Invitacion (N) ──── (1) Usuario [emisor]
Invitacion (N) ──── (1) Usuario [receptor]
Invitacion (N) ──── (1) [Encuentro | Equipo | Torneo]  -- polimórfico, ver nota abajo
```

**Nota sobre `Invitacion` polimórfica:** en vez de una FK nullable por tipo (frágil), se
recomienda un diseño con `tipo_objetivo` (`ENCUENTRO`/`EQUIPO`/`TORNEO`) + `objetivo_id`, con
integridad reforzada a nivel de servicio (no de FK de BD), o bien tres tablas de invitación
separadas si se prioriza integridad referencial estricta sobre reutilización de código. Esto es
una decisión de diseño a validar contigo.

### 5.1.1 `ComprobantePago` (nueva — modalidad Protegida sin pasarela propia)

```
ComprobantePago
  id                UUID PK
  reserva_id        UUID FK -> Reserva
  usuario_id        UUID FK -> Usuario (quien sube el comprobante)
  medio_pago        VARCHAR   -- 'NEQUI' | 'TRANSFERENCIA' | 'OTRO'
  referencia         VARCHAR   -- número de referencia/transacción declarado por el usuario
  imagen_url         VARCHAR   -- captura subida a Object Storage
  estado             VARCHAR   -- 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO'
  confirmado_por     UUID FK -> Usuario (dueño de cancha), nullable
  confirmado_en      TIMESTAMPTZ, nullable
  creado_en          TIMESTAMPTZ
```

También se necesita `MedioPagoCancha` (datos de Nequi/cuenta que el dueño publica en su cancha
para que el jugador sepa a dónde transferir) — tabla simple `cancha_id, tipo, dato (número/cuenta), alias`.

### 5.1.2 `RegistroAsistencia` y `CalificacionAsistencia` (nueva — flujo de no-show)

Flujo confirmado: tras el partido hay una **ventana de 24 horas** donde (a) cada jugador confirma
si asistió, y (b) el organizador del encuentro confirma si el encuentro se realizó exitosamente.
Esto alimenta una calificación de asistencia por jugador y por equipo.

```
RegistroAsistencia
  id                    UUID PK
  encuentro_id          UUID FK -> Encuentro
  usuario_id            UUID FK -> Usuario
  equipo_id             UUID FK -> Equipo, nullable  -- si participó como parte de un equipo
  confirmado_jugador     BOOLEAN, nullable   -- null = no respondió dentro de la ventana
  confirmado_jugador_en  TIMESTAMPTZ, nullable
  confirmado_organizador BOOLEAN, nullable   -- el organizador valida independientemente
  confirmado_organizador_en TIMESTAMPTZ, nullable
  estado_final           VARCHAR   -- 'ASISTIO' | 'NO_ASISTIO' | 'DISCREPANCIA_NO_CONFIRMADO' (calculado, ver regla abajo)
  creado_en               TIMESTAMPTZ

CalificacionAsistencia
  id            UUID PK
  usuario_id    UUID FK -> Usuario, nullable  -- uno de los dos, no ambos
  equipo_id     UUID FK -> Equipo, nullable
  total_convocatorias   INT
  total_asistencias     INT
  total_discrepancias   INT   -- cuenta aparte, pondera distinto que una inasistencia confirmada
  porcentaje_asistencia NUMERIC(5,2)  -- recalculado por evento, no por query pesado
  actualizado_en         TIMESTAMPTZ
```

**Regla de conciliación (`estado_final`) — decisión confirmada:** cuando jugador y organizador
coinciden, es directo (`ASISTIO`/`NO_ASISTIO`). Cuando **difieren**, o cuando **ninguno confirma**
dentro de las 24h, el registro pasa a un tercer estado — `DISCREPANCIA_NO_CONFIRMADO` — que
**afecta la calificación negativamente, pero en menor medida que una inasistencia confirmada**.
El objetivo explícito de este estado es incentivar a ambas partes a confirmar a tiempo. En el
cálculo de `porcentaje_asistencia` esto implica una ponderación distinta (ej. una asistencia sin
confirmar cuenta como una fracción de inasistencia, no como inasistencia completa) — el peso
exacto queda como parámetro de configuración de plataforma, igual que la ventana de pago.

`porcentaje_asistencia` se recalcula de forma incremental cuando se cierra un `RegistroAsistencia`
(evento de dominio), no con un `COUNT()` sobre toda la tabla en cada consulta — importante para
que el perfil de un jugador con miles de partidos siga cargando rápido.

### 5.2 Índices críticos

| Tabla | Índice | Propósito |
|---|---|---|
| `reserva` | GIST exclusion (cancha_id, rango_horario) | Prevención de doble reserva (sección 3) |
| `reserva` | btree (usuario_id, fecha) | Historial de reservas del jugador |
| `cancha` | btree (dueño_id) | Panel del dueño de cancha |
| `invitacion` | btree (receptor_id, estado) | Bandeja de invitaciones pendientes (consulta muy frecuente) |
| `encuentro` | btree (fecha, nivel_deportivo) | Búsqueda de encuentros disponibles |
| `miembro_equipo` | btree (equipo_id), unique(equipo_id, usuario_id) | Evitar membresías duplicadas |
| `comprobante_pago` | btree (reserva_id, estado) | Panel de confirmación del dueño de cancha |
| `registro_asistencia` | btree (encuentro_id), btree (usuario_id) | Cierre de ventana 24h y cálculo de calificación |

### 5.3 Migraciones
Flyway, versionadas desde el primer script (`V1__init_schema.sql`), una migración por cambio
estructural — nunca editar una migración ya aplicada en un ambiente compartido.

---

## 6. Seguridad y control de acceso

- **Autenticación:** JWT de corta duración (15 min) + refresh token (rotación en cada uso,
  almacenado hasheado en BD para poder revocar).
- **Autorización:** Spring Security con roles base (`JUGADOR_BASICO`, `JUGADOR_PREMIUM`,
  `DUEÑO_CANCHA`, `ADMIN`), pero **el nivel de plan del dueño de cancha (básico/profesional/
  empresarial) no debe modelarse como rol** sino como permisos derivados de la `Suscripcion`
  activa, evaluados en la capa de servicio — así un cambio de plan no requiere reasignar roles.
- **Downgrade de suscripción — decisión confirmada:** los equipos creados por un Jugador Premium
  **no se eliminan ni se bloquean**, pero dejan de aparecer en resultados de búsqueda para ser
  invitados a encuentros/torneos mientras el creador no tenga una suscripción activa. Al
  reactivar, el equipo vuelve a ser visible automáticamente. Esto se modela como un **flag
  derivado**, no almacenado de forma independiente: `Equipo.visible_en_busqueda` se recalcula
  vía evento de dominio (`SuscripcionActivada` / `SuscripcionVencida`) publicado por el módulo
  `subscriptions`, y el módulo `teams` lo escucha y actualiza el flag — evita tener que hacer
  join con `Suscripcion` en cada búsqueda de equipos, que es una consulta de alta frecuencia.
  Queda pendiente confirmar si esto también aplica a torneos/encuentros ya creados por ese
  usuario (ver sección 9).

- **Downgrade de suscripción — torneos y encuentros (decisión confirmada, distinta a equipos):**
  a diferencia de los equipos, un torneo o encuentro creado por un Premium que baja de plan
  **no se oculta** — se marca como `SUSPENDIDO`. En ese estado sigue siendo **visible** (jugadores
  y equipos inscritos lo pueden consultar), pero se **bloquean las acciones de administración**:
  registrar marcadores/resultados, avanzar rondas, invitar nuevos participantes, etc. Al
  reactivar la suscripción, el torneo/encuentro vuelve a `ACTIVO` y esas acciones se habilitan de
  nuevo. Esto requiere que `Torneo` y `Encuentro` tengan su propio estado `SUSPENDIDO` (no basta
  con el flag de visibilidad que usan los equipos) y que cada acción administrativa valide ese
  estado antes de ejecutarse — es una validación transversal, buen candidato para un aspecto/
  interceptor común en la capa de servicio en vez de repetirla en cada caso de uso.

---

## 7. Escalabilidad para miles de usuarios concurrentes

**Alcance geográfico confirmado:** lanzamiento en Pasto, Colombia, con expansión planeada a
nivel nacional. Esto simplifica el diseño inicial (una sola moneda — COP, una sola zona horaria),
pero el modelo de `Cancha` debe incluir `ciudad`/`departamento` como campos estructurados desde
ya (no como texto libre) para que la expansión nacional sea un problema de datos, no de
arquitectura — búsquedas y filtros ya deben aceptar un parámetro de ciudad aunque hoy solo exista
una.

- Backend **stateless** → escalado horizontal trivial (N instancias detrás del load balancer).
- **Redis** para: caché de disponibilidad de canchas (TTL corto, invalidado en cada reserva) y
  rate limiting por usuario.
- **Réplicas de lectura de Postgres** para búsquedas/listados (encuentros disponibles, historial,
  torneos) — las escrituras críticas (reservas) van siempre al primario.
- **Paginación obligatoria** (cursor-based, no offset, para listados grandes como historial o
  búsqueda de canchas).
- **Cola de mensajes** para notificaciones push y jobs asíncronos (cierre de ventana de pago,
  cierre de ventana de asistencia a las 24h, cálculo incremental de `CalificacionAsistencia`).
- **Notificaciones — decisión confirmada:** solo push (FCM/APNs) disparadas por eventos de
  negocio relevantes (reserva confirmada, reserva desplazada, invitación recibida, encuentro
  cancelado, comprobante de pago confirmado/rechazado, ventana de asistencia abierta). No se
  requiere WebSocket ni actualizaciones en tiempo real — esto simplifica bastante la
  infraestructura (no hay que mantener conexiones persistentes ni un servicio de presencia).
- **CDN** para fotos de perfil, escudos de equipo, fotos de canchas (no servir binarios desde el
  backend).
- Particionamiento de `reserva` por fecha queda como optimización futura si el volumen lo
  justifica — no se implementa desde el día 1 (complejidad prematura).

---

## 8. Observabilidad

- Logging estructurado (JSON) con `trace_id` por request, propagado en logs y eventos async.
- Métricas de negocio desde el inicio (no solo técnicas): reservas creadas/canceladas por hora,
  tasa de conflictos de hold, tiempo entre hold y confirmación.
- Health checks por módulo para detectar degradación temprana.

---

## 9. Decisiones confirmadas

Todas las preguntas funcionales necesarias para avanzar quedaron resueltas. Resumen completo:

| # | Tema | Decisión |
|---|---|---|
| 1 | Pagos | Sin pasarela propia. Dos modalidades: Informal (pago presencial, riesgo de desplazamiento) y Protegida (ventana global + comprobante externo + confirmación manual del dueño) |
| 2 | Política de cancelación | Global: gratuita hasta **2 horas antes** del partido; penalización después (mecanismo exacto por definir en implementación) |
| 3 | Ventana de pago (Modalidad Protegida) | Valor **global de plataforma**, no por dueño ni por jugador; se cuenta desde el instante de creación de la reserva |
| 4 | Downgrade de suscripción — equipos | Se conservan, quedan **ocultos** en búsquedas hasta reactivación (flag recalculado por evento) |
| 5 | Downgrade de suscripción — torneos/encuentros | Pasan a **`SUSPENDIDO`**: visibles, pero con acciones de administración bloqueadas hasta reactivar |
| 6 | Alcance geográfico | Pasto, Colombia inicialmente; `ciudad`/`departamento` estructurados desde el modelo para expansión nacional |
| 7 | Notificaciones | Solo push por eventos relevantes, sin tiempo real/WebSocket |
| 8 | No-show / asistencia | Ventana de 24h con confirmación doble; discrepancia o falta de confirmación de ambas partes genera `DISCREPANCIA_NO_CONFIRMADO`, que penaliza la calificación de forma más leve que una inasistencia confirmada |

Los únicos valores que quedan como **parámetros de configuración a afinar en implementación**
(no bloquean el diseño) son: minutos exactos de la ventana de pago protegida, porcentaje/forma de
la penalización por cancelación tardía, y el peso relativo de `DISCREPANCIA_NO_CONFIRMADO` en el
cálculo de `porcentaje_asistencia`. Todos viven en `configuracion_global`, así que ajustarlos no
requiere cambios de esquema.

---

## 10. Próximos pasos sugeridos (alineado a SDD / OpenSpec)

Con esta base, el siguiente paso natural es abrir una `capability` de OpenSpec por dominio,
empezando por la más riesgosa técnicamente:

1. `bookings` (reservas) — spec detallada de la máquina de estados y constraints de la sección 3-4.
2. `courts` (canchas y disponibilidad).
3. `invitations` (módulo transversal).
4. `matches`, `teams`, `tournaments`.
5. `subscriptions` (planes y permisos derivados).

Con todas las reglas de negocio confirmadas, ya podemos redactar la primera capability
(`bookings`) en formato OpenSpec — es la más riesgosa técnicamente y la que más reglas nuevas
incorporó en esta sesión (modalidades, desplazamiento, comprobantes de pago).
