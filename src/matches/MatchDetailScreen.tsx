import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Avatar, List, Text } from 'react-native-paper';

import { useConfirmOrganizerAttendance } from '../attendance/hooks/useConfirmOrganizerAttendance';
import { useConfirmOwnAttendance } from '../attendance/hooks/useConfirmOwnAttendance';
import { useMatchAttendance } from '../attendance/hooks/useMatchAttendance';
import type { AttendanceRecord } from '../attendance/api/types';
import { AvisoReservaInformal } from '../bookings/components/AvisoReservaInformal';
import { useBooking } from '../bookings/hooks/useBooking';
import { useAcceptInvitation } from '../invitations/hooks/useAcceptInvitation';
import { useReceivedInvitation } from '../invitations/hooks/useReceivedInvitation';
import { useRejectInvitation } from '../invitations/hooks/useRejectInvitation';
import { AppCard } from '../shared/components/Card';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useCancelMatch } from './hooks/useCancelMatch';
import { useJoinMatch } from './hooks/useJoinMatch';
import { useLeaveMatch } from './hooks/useLeaveMatch';
import { useMatch } from './hooks/useMatch';
import type { Participant } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

const DOS_HORAS_MS = 2 * 60 * 60 * 1000;

const ETIQUETA_ESTADO: Record<string, string> = {
  ABIERTO: 'Abierto',
  CANCELADO: 'Cancelado',
  REALIZADO: 'Realizado',
  SUSPENDIDO: 'Suspendido',
};

const ETIQUETA_RANGO_EDAD: Record<string, string> = {
  INFANTIL: 'Infantil (0 a 13 años)',
  JUVENIL: 'Juvenil (14 a 18 años)',
  LIBRE: 'Libre (cualquier edad)',
  SENIOR: 'Senior (50 años en adelante)',
};

const ETIQUETA_NIVEL: Record<string, string> = {
  ENTRENAMIENTO: 'Entrenamiento',
  RECREATIVO: 'Recreativo',
  COMPETITIVO: 'Competitivo',
};

const ETIQUETA_GENERO: Record<string, string> = {
  MASCULINO: 'Masculino',
  FEMENINO: 'Femenino',
  MIXTO: 'Mixto',
};

const ETIQUETA_TIPO_INVITACION: Record<string, string> = {
  ABIERTA: 'Abierta',
  CERRADA: 'Cerrada',
};

function etiquetaRangoEdad(encuentro: {
  rangoEdad: string | null;
  edadMinima: number | null;
  edadMaxima: number | null;
}): string | null {
  if (!encuentro.rangoEdad) {
    return null;
  }
  if (encuentro.rangoEdad === 'PERSONALIZADO') {
    return `Personalizada (${encuentro.edadMinima} a ${encuentro.edadMaxima} años)`;
  }
  return ETIQUETA_RANGO_EDAD[encuentro.rangoEdad] ?? encuentro.rangoEdad;
}

const ETIQUETA_ESTADO_ASISTENCIA: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  ASISTIO: 'Asistió',
  NO_ASISTIO: 'No asistió',
  DISCREPANCIA_NO_CONFIRMADO: 'Discrepancia',
};

export function MatchDetailScreen() {
  // Sin genérico: navega fuera de MatchesStack (a la tab "Perfil") — mismo patrón que
  // CourtDetailScreen de courts.
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<MatchesStackParamList, 'MatchDetail'>>();
  const usuarioId = useSessionStore((state) => state.sesion?.usuarioId);
  const encuentroQuery = useMatch(params.encuentroId);
  const unirse = useJoinMatch(params.encuentroId);
  const salir = useLeaveMatch(params.encuentroId);
  const cancelar = useCancelMatch(params.encuentroId);
  const asistenciaQuery = useMatchAttendance(
    params.encuentroId,
    encuentroQuery.data?.encuentro?.estado === 'REALIZADO',
  );
  const confirmarPropia = useConfirmOwnAttendance(params.encuentroId);
  const confirmarOrganizador = useConfirmOrganizerAttendance(params.encuentroId);
  const encuentroCargado = encuentroQuery.data?.encuentro ?? null;
  const invitacionPendiente = useReceivedInvitation(
    'ENCUENTRO',
    params.encuentroId,
    !!encuentroCargado && encuentroCargado.organizadorId !== usuarioId,
  );
  const esOrganizadorCargado = !!encuentroCargado && encuentroCargado.organizadorId === usuarioId;
  // Solo el organizador (titular) puede ver su reserva; sin reserva el hook no consulta.
  const reservaVinculada = useBooking(esOrganizadorCargado ? (encuentroCargado?.reservaId ?? '') : '');
  const aceptarInvitacion = useAcceptInvitation();
  const rechazarInvitacion = useRejectInvitation();

  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  const [cancelarReservaTambien, setCancelarReservaTambien] = useState(false);
  const [seríaTardia, setSeríaTardia] = useState(false);
  const [seleccionChecklist, setSeleccionChecklist] = useState<Record<string, boolean>>({});
  const [conflictosChecklist, setConflictosChecklist] = useState<string[]>([]);

  if (encuentroQuery.isLoading) {
    return <LoadingState testID="encuentro-cargando" />;
  }

  if (encuentroQuery.isError) {
    return <ErrorState onRetry={() => encuentroQuery.refetch()} />;
  }

  if (!encuentroQuery.data?.disponible || !encuentroQuery.data.encuentro) {
    return <EmptyState message="Este encuentro no está disponible." />;
  }

  const encuentro = encuentroQuery.data.encuentro;
  const esOrganizador = encuentro.organizadorId === usuarioId;
  const yaParticipa = encuentro.participantes.some((p) => p.usuarioId === usuarioId);
  const abierto = encuentro.estado === 'ABIERTO';
  const realizado = encuentro.estado === 'REALIZADO';
  const puedeUnirse = abierto && !yaParticipa && encuentro.cuposRestantes > 0 && encuentro.tipoInvitacion === 'ABIERTA';
  const puedeSalir = abierto && yaParticipa && !esOrganizador;
  const puedeCancelar = abierto && esOrganizador;
  const puedeConvocar = abierto && esOrganizador && encuentroQuery.data.esFuturo;
  const invitacion = abierto && !yaParticipa ? (invitacionPendiente.data ?? null) : null;
  const reservaActual = reservaVinculada.data?.reserva;
  const reservaInformal = reservaActual?.modalidad === 'INFORMAL' && reservaActual.estado === 'ACTIVA';

  function irAReserva() {
    navigation.navigate('Canchas', { screen: 'BookingDetail', params: { reservaId: encuentro!.reservaId } } as never);
  }

  const registrosAsistencia = asistenciaQuery.data?.registros ?? [];
  const miRegistro = registrosAsistencia.find((registro) => registro.usuarioId === usuarioId);

  function nombreParticipante(participanteUsuarioId: string): string {
    return (
      encuentro!.participantes.find((p) => p.usuarioId === participanteUsuarioId)?.nombre ??
      'Jugador sin perfil completado'
    );
  }

  function alternarChecklist(participanteUsuarioId: string, asistio: boolean) {
    setSeleccionChecklist((actual) => ({ ...actual, [participanteUsuarioId]: asistio }));
  }

  function guardarChecklist() {
    const registros = Object.entries(seleccionChecklist).map(([usuarioIdSeleccionado, asistio]) => ({
      usuarioId: usuarioIdSeleccionado,
      asistio,
    }));
    if (registros.length === 0) {
      return;
    }
    confirmarOrganizador.mutate(
      { registros },
      {
        onSuccess: (respuesta) => {
          setConflictosChecklist(respuesta.conflictos);
          setSeleccionChecklist({});
        },
      },
    );
  }

  function verPerfil(participanteUsuarioId: string) {
    navigation.navigate('Perfil', { screen: 'PlayerProfile', params: { usuarioId: participanteUsuarioId } } as never);
  }

  function iniciarCancelacion() {
    setCancelarReservaTambien(false);
    setSeríaTardia(false);
    setConfirmandoCancelacion(true);
  }

  function alternarCancelarReserva() {
    const nuevoValor = !cancelarReservaTambien;
    setCancelarReservaTambien(nuevoValor);
    if (nuevoValor) {
      // Date.now() en un event handler es válido (no es render).
      setSeríaTardia(new Date(encuentro!.inicio).getTime() - Date.now() < DOS_HORAS_MS);
    }
  }

  async function confirmarCancelacion() {
    try {
      await cancelar.mutateAsync(cancelarReservaTambien);
    } catch {
      // El error ya queda reflejado en cancelar.error, mostrado más abajo.
    } finally {
      setConfirmandoCancelacion(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">{encuentro.titulo}</Text>
      {encuentro.descripcion ? <Text variant="bodyMedium">{encuentro.descripcion}</Text> : null}
      <Text variant="bodyMedium">
        {new Date(encuentro.inicio).toLocaleString()} — {new Date(encuentro.fin).toLocaleTimeString()}
      </Text>
      <Text variant="bodyMedium">Nivel: {ETIQUETA_NIVEL[encuentro.nivel] ?? encuentro.nivel}</Text>
      <Text variant="bodyMedium" testID="encuentro-estado">
        Estado: {ETIQUETA_ESTADO[encuentro.estado] ?? encuentro.estado}
      </Text>
      <Text variant="bodyMedium">
        Cupos: {encuentro.cuposRestantes}/{encuentro.cupoMaximo}
      </Text>
      <Text variant="bodyMedium">Género: {ETIQUETA_GENERO[encuentro.genero] ?? encuentro.genero}</Text>
      {etiquetaRangoEdad(encuentro) ? (
        <Text variant="bodyMedium">Rango de edad: {etiquetaRangoEdad(encuentro)}</Text>
      ) : null}
      <Text variant="bodyMedium" testID="encuentro-tipo-invitacion">
        Invitación: {ETIQUETA_TIPO_INVITACION[encuentro.tipoInvitacion] ?? encuentro.tipoInvitacion}
      </Text>

      {encuentro.cancha ? (
        <List.Item
          testID="encuentro-cancha"
          title={encuentro.cancha.nombre}
          description={encuentro.cancha.direccion}
          left={(props) => <List.Icon {...props} icon="soccer-field" />}
          style={styles.cancha}
        />
      ) : null}

      {invitacion ? (
        <AppCard testID="encuentro-invitacion" style={styles.invitacion}>
          <AppCard.Title
            title="Te invitaron a este encuentro"
            subtitle={invitacion.emisorNombre ? `Invitación de ${invitacion.emisorNombre}` : undefined}
            left={(props) => <Avatar.Icon {...props} icon="email-outline" />}
          />
          {aceptarInvitacion.isError || rechazarInvitacion.isError ? (
            <AppCard.Content>
              <Text variant="bodyMedium" style={styles.mensajeError}>
                {mensajeErrorAccion(aceptarInvitacion.error ?? rechazarInvitacion.error)}
              </Text>
            </AppCard.Content>
          ) : null}
          <AppCard.Actions>
            <AppButton
              variant="ghost"
              testID="encuentro-invitacion-rechazar"
              onPress={() => rechazarInvitacion.mutate(invitacion.id)}
              loading={rechazarInvitacion.isPending}
              disabled={rechazarInvitacion.isPending || aceptarInvitacion.isPending}
            >
              Rechazar
            </AppButton>
            <AppButton
              variant="primary"
              testID="encuentro-invitacion-aceptar"
              onPress={() => aceptarInvitacion.mutate({ id: invitacion.id })}
              loading={aceptarInvitacion.isPending}
              disabled={aceptarInvitacion.isPending || rechazarInvitacion.isPending}
            >
              Aceptar
            </AppButton>
          </AppCard.Actions>
        </AppCard>
      ) : null}

      {esOrganizador && encuentro.reservaId && abierto ? (
        reservaInformal ? (
          <AvisoReservaInformal testID="encuentro-aviso-reserva-informal" onPagarFormalmente={irAReserva} />
        ) : (
          <AppButton
            variant="outline"
            icon="cash"
            testID="encuentro-ver-reserva"
            onPress={irAReserva}
            style={styles.boton}
          >
            Ver reserva y pago
          </AppButton>
        )
      ) : null}

      {encuentro.estado === 'SUSPENDIDO' ? (
        <Text variant="bodyMedium" style={styles.aviso} testID="encuentro-suspendido">
          El organizador perdió su condición Premium. Este encuentro se reactivará automáticamente si la recupera.
        </Text>
      ) : null}

      <View style={styles.organizador} testID="encuentro-organizador">
        {encuentro.organizadorFotoUrl ? (
          <Avatar.Image size={40} source={{ uri: encuentro.organizadorFotoUrl }} />
        ) : (
          <Avatar.Icon size={40} icon="account" />
        )}
        <AppButton variant="ghost" onPress={() => verPerfil(encuentro.organizadorId)}>
          {encuentro.organizadorNombre ?? 'Organizador'}
        </AppButton>
      </View>

      {puedeConvocar ? (
        <AppButton
          variant="outline"
          testID="encuentro-convocar"
          onPress={() => navigation.navigate('SentInvitations', { encuentroId: encuentro.id })}
          style={styles.boton}
        >
          Convocar jugadores
        </AppButton>
      ) : null}

      <Text variant="titleMedium">Participantes</Text>
      <FlatList
        data={encuentro.participantes}
        keyExtractor={(participante) => participante.usuarioId}
        renderItem={({ item }: { item: Participant }) => {
          const registro = registrosAsistencia.find((r) => r.usuarioId === item.usuarioId);
          return (
            <View style={styles.filaParticipante} testID={`participante-${item.usuarioId}`}>
              <AppButton variant="ghost" onPress={() => verPerfil(item.usuarioId)}>
                {item.nombre ?? 'Jugador sin perfil completado'}
              </AppButton>
              {realizado && registro ? (
                <Text variant="bodySmall" testID={`participante-${item.usuarioId}-asistencia`}>
                  {ETIQUETA_ESTADO_ASISTENCIA[registro.estadoFinal] ?? registro.estadoFinal}
                </Text>
              ) : null}
            </View>
          );
        }}
      />

      {realizado ? (
        asistenciaQuery.isLoading ? (
          <LoadingState testID="asistencia-cargando" />
        ) : asistenciaQuery.isError ? (
          <ErrorState onRetry={() => asistenciaQuery.refetch()} />
        ) : (
          <View style={styles.seccionAsistencia}>
            <Text variant="titleMedium">Asistencia</Text>

            {!esOrganizador && miRegistro ? (
              confirmarPropia.isError ? (
                <Text variant="bodyMedium" style={styles.mensajeError}>
                  {mensajeErrorAsistencia(confirmarPropia.error)}
                </Text>
              ) : null
            ) : null}

            {!esOrganizador &&
            miRegistro &&
            miRegistro.confirmadoJugador === null &&
            miRegistro.estadoFinal === 'PENDIENTE' ? (
              <View style={styles.filaBotones}>
                <AppButton
                  variant="primary"
                  testID="asistencia-confirmar-si"
                  onPress={() => confirmarPropia.mutate(true)}
                  loading={confirmarPropia.isPending}
                  disabled={confirmarPropia.isPending}
                >
                  Asistí
                </AppButton>
                <AppButton
                  variant="ghost"
                  testID="asistencia-confirmar-no"
                  onPress={() => confirmarPropia.mutate(false)}
                  loading={confirmarPropia.isPending}
                  disabled={confirmarPropia.isPending}
                >
                  No asistí
                </AppButton>
              </View>
            ) : !esOrganizador && miRegistro ? (
              <Text variant="bodyMedium" testID="asistencia-mi-estado">
                Tu asistencia: {ETIQUETA_ESTADO_ASISTENCIA[miRegistro.estadoFinal] ?? miRegistro.estadoFinal}
              </Text>
            ) : null}

            {esOrganizador ? (
              <View style={styles.checklist} testID="asistencia-checklist">
                {confirmarOrganizador.isError ? (
                  <Text variant="bodyMedium" style={styles.mensajeError}>
                    No se pudo guardar la asistencia. Revisá tu conexión e intentá de nuevo.
                  </Text>
                ) : null}
                {registrosAsistencia.map((registro: AttendanceRecord) => {
                  const inmutable = registro.estadoFinal !== 'PENDIENTE' || registro.confirmadoOrganizador !== null;
                  const seleccionActual = seleccionChecklist[registro.usuarioId];
                  const tuvoConflicto = conflictosChecklist.includes(registro.usuarioId);
                  return (
                    <View
                      key={registro.usuarioId}
                      style={styles.filaChecklist}
                      testID={`asistencia-checklist-${registro.usuarioId}`}
                    >
                      <Text variant="bodyMedium">{nombreParticipante(registro.usuarioId)}</Text>
                      {inmutable ? (
                        <Text variant="bodySmall">
                          {ETIQUETA_ESTADO_ASISTENCIA[registro.estadoFinal] ?? registro.estadoFinal}
                        </Text>
                      ) : (
                        <View style={styles.filaBotones}>
                          <AppButton
                            variant={seleccionActual === true ? 'primary' : 'outline'}
                            testID={`asistencia-checklist-${registro.usuarioId}-si`}
                            onPress={() => alternarChecklist(registro.usuarioId, true)}
                          >
                            Asistió
                          </AppButton>
                          <AppButton
                            variant={seleccionActual === false ? 'primary' : 'outline'}
                            testID={`asistencia-checklist-${registro.usuarioId}-no`}
                            onPress={() => alternarChecklist(registro.usuarioId, false)}
                          >
                            No asistió
                          </AppButton>
                        </View>
                      )}
                      {tuvoConflicto ? (
                        <Text
                          variant="bodySmall"
                          testID={`asistencia-checklist-${registro.usuarioId}-conflicto`}
                          style={styles.mensajeError}
                        >
                          No se pudo confirmar.
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
                <AppButton
                  variant="primary"
                  testID="asistencia-checklist-guardar"
                  onPress={guardarChecklist}
                  loading={confirmarOrganizador.isPending}
                  disabled={confirmarOrganizador.isPending || Object.keys(seleccionChecklist).length === 0}
                  style={styles.boton}
                >
                  Guardar asistencia
                </AppButton>
              </View>
            ) : null}
          </View>
        )
      ) : null}

      {(unirse.isError || salir.isError) && (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorAccion(unirse.error ?? salir.error)}
        </Text>
      )}

      {puedeUnirse ? (
        <AppButton
          variant="primary"
          testID="encuentro-unirse"
          onPress={() => unirse.mutate()}
          loading={unirse.isPending}
          disabled={unirse.isPending}
          style={styles.boton}
        >
          Unirse
        </AppButton>
      ) : null}

      {puedeSalir ? (
        <AppButton
          variant="outline"
          testID="encuentro-salir"
          onPress={() => salir.mutate()}
          loading={salir.isPending}
          disabled={salir.isPending}
          style={styles.boton}
        >
          Salir
        </AppButton>
      ) : null}

      {cancelar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorCancelar(cancelar.error)}
        </Text>
      ) : null}

      {puedeCancelar ? (
        confirmandoCancelacion ? (
          <View style={styles.confirmacion} testID="encuentro-confirmar-cancelacion">
            <Text variant="bodyMedium">¿Confirmás que querés cancelar este encuentro?</Text>
            {encuentro.reservaId ? (
              <>
                <AppButton
                  variant="ghost"
                  testID="encuentro-cancelar-reserva-tambien"
                  onPress={alternarCancelarReserva}
                >
                  {cancelarReservaTambien ? 'Cancelar también la reserva: Sí' : 'Cancelar también la reserva: No'}
                </AppButton>
                {cancelarReservaTambien && seríaTardia ? (
                  <Text variant="bodyMedium" style={styles.aviso}>
                    Faltan menos de 2 horas para el inicio: la cancelación de la reserva se marcará como tardía.
                  </Text>
                ) : null}
              </>
            ) : null}
            <View style={styles.filaBotones}>
              <AppButton variant="ghost" onPress={() => setConfirmandoCancelacion(false)}>
                Volver
              </AppButton>
              <AppButton
                variant="danger"
                testID="encuentro-confirmar-cancelacion-boton"
                onPress={confirmarCancelacion}
                loading={cancelar.isPending}
                disabled={cancelar.isPending}
              >
                Confirmar cancelación
              </AppButton>
            </View>
          </View>
        ) : (
          <AppButton variant="outline" testID="encuentro-cancelar" onPress={iniciarCancelacion} style={styles.boton}>
            Cancelar encuentro
          </AppButton>
        )
      ) : null}
    </View>
  );
}

function mensajeErrorAccion(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Esa acción ya no es posible — el encuentro cambió de estado o el cupo se llenó.';
  }
  return 'No se pudo completar la acción. Revisá tu conexión e intentá de nuevo.';
}

function mensajeErrorAsistencia(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Ya no podés confirmar tu asistencia (ya la confirmaste, o venció la ventana de 24 horas).';
  }
  return 'No se pudo guardar tu asistencia. Revisá tu conexión e intentá de nuevo.';
}

function mensajeErrorCancelar(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return 'No tenés permiso para cancelar este encuentro.';
  }
  if (error instanceof ApiError && error.status === 409) {
    return 'Este encuentro ya no se puede cancelar.';
  }
  return 'No se pudo cancelar el encuentro. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  cancha: {
    paddingHorizontal: 0,
  },
  invitacion: {
    marginVertical: spacing.sm,
  },
  organizador: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  filaParticipante: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seccionAsistencia: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  checklist: {
    gap: spacing.sm,
  },
  filaChecklist: {
    marginBottom: spacing.sm,
  },
  aviso: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  confirmacion: {
    marginTop: spacing.md,
  },
  filaBotones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.md,
  },
});
