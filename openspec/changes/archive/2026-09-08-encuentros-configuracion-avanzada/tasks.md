## 1. `matches` — tipos y API

- [x] 1.1 `matches/api/types.ts`: renombrar `Nivel` a `ENTRENAMIENTO|RECREATIVO|COMPETITIVO`; agregar
      `RangoEdad`, `Genero`, `TipoInvitacion`; extender `Match` con `municipioId`, `rangoEdad`,
      `edadMinima`, `edadMaxima`, `genero`, `tipoInvitacion`; extender `CreateMatchRequest` con los
      mismos campos opcionales.
- [x] 1.2 `matches/api/matchesApi.ts`: agregar el parámetro `genero` a la búsqueda.
- [x] 1.3 `matches/hooks/useMatchesSearch.ts`: agregar `genero` a los filtros.

## 2. `matches` — pantalla de creación

- [x] 2.1 `MatchCreateScreen.tsx`: renombrar las etiquetas de nivel a Entrenamiento/Recreativo/
      Competitivo.
- [x] 2.2 Agregar selector de rango de edad (Infantil/Juvenil/Libre/Senior/Personalizado); con
      Personalizado, mostrar dos campos numéricos (edad mínima/máxima) y validar en cliente antes
      de enviar (ambos obligatorios, mínima < máxima).
- [x] 2.3 Agregar selector de género (Masculino/Femenino/Mixto).
- [x] 2.4 Agregar selector de tipo de invitación (Abierta/Cerrada, default Abierta).

## 3. `matches` — búsqueda y bifurcación por rol

- [x] 3.1 `MatchesSearchScreen.tsx`: renombrar etiquetas de nivel; agregar filtro de género; el
      botón "Crear encuentro" solo se muestra con rol `DUENO_CANCHA` o Premium activo (mismo
      patrón que `TournamentsSearchScreen`).
- [x] 3.2 `MyMatchesScreen.tsx`: mostrar nivel y estado de cada encuentro; agregar filtro por fecha
      (`CampoFecha`, aplicado en cliente sobre la lista ya obtenida).
- [x] 3.3 Nueva `MatchesHomeScreen.tsx` (mismo patrón que `TeamsHomeScreen`): `JUGADOR_BASICO` →
      `MyMatchesScreen`, cualquier otro rol → `MatchesSearchScreen`.
- [x] 3.4 `MatchesStack.tsx`: la ruta `MatchesHome` pasa a apuntar a `MatchesHomeScreen`.

## 4. `matches` — detalle

- [x] 4.1 `MatchDetailScreen.tsx`: mostrar rango de edad, género y tipo de invitación cuando
      apliquen; ocultar "Unirse" si `tipoInvitacion === 'CERRADA'`.

## 5. `invitations` — envío a un equipo completo

- [x] 5.1 `invitations/api/types.ts`: `SendInvitationRequest.receptorId` pasa a opcional, agregar
      `equipoId` opcional; nuevo `MotivoOmision`, `MiembroOmitido`, `TeamInvitationBatchResponse`.
- [x] 5.2 `invitations/api/invitationsApi.ts`: nueva `enviarInvitacionAEquipo`.
- [x] 5.3 Nuevo hook `useSendTeamInvitation` (invalida la misma query key que `useSendInvitation`).
- [x] 5.4 `SentInvitationsPanel.tsx`: nueva prop `permiteEquipo?: boolean`; cuando es `true`, agrega
      una sección de formulario alternativa con campo `equipoId` y muestra el resultado de lote
      (creadas/omitidas con motivo) tras enviar.
- [x] 5.5 `SentInvitationsScreen.tsx` (matches): pasar `permiteEquipo`.

## 6. Pruebas

- [x] 6.1 `MatchCreateScreen.test.tsx`: nuevas etiquetas de nivel; rango de edad Personalizado
      válido/incompleto/inválido; género; tipo de invitación en el payload enviado.
- [x] 6.2 `MatchesSearchScreen.test.tsx`: filtro de género; botón crear solo con rol/Premium
      habilitado.
- [x] 6.3 `MyMatchesScreen.test.tsx`: nivel/estado visibles; filtro por fecha.
- [x] 6.4 Nuevo `MatchesHomeScreen.test.tsx`: bifurcación por rol.
- [x] 6.5 `MatchDetailScreen.test.tsx`: campos nuevos visibles; "Unirse" ausente en `CERRADA`.
- [x] 6.6 `SentInvitationsScreen.test.tsx`/`SentInvitationsPanel` (vía sus wrappers): envío por
      equipo exitoso, con omitidos, sin ningún elegible (409), equipo inexistente/disuelto; el modo
      por equipo no aparece en `TeamInvitationsScreen`/`TournamentInvitationsScreen`... (nombre
      real: pantalla de convocatoria de torneos).
- [x] 6.7 Correr `npx tsc --noEmit` y la suite completa (`npm test`); confirmar cero regresiones.
      (`tsc` limpio; 383/384 tests — el único fallo es el flake preexistente de
      `RootNavigator.test.tsx`, no relacionado a este change.)

## 7. Documentación

- [ ] 7.1 Confirmar que `docs/casosdeuso.md` (repo backend) queda marcable como cubierto para
      CU-08, CU-13 y CU-17 una vez este change quede archivado.
