import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

import { useConfirmOrganizerAttendance } from '../attendance/hooks/useConfirmOrganizerAttendance';
import { useConfirmOwnAttendance } from '../attendance/hooks/useConfirmOwnAttendance';
import { useMatchAttendance } from '../attendance/hooks/useMatchAttendance';
import type { AttendanceRecord } from '../attendance/api/types';
import { ApiError } from '../shared/api/httpClient';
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
  const asistenciaQuery = useMatchAttendance(params.encuentroId, encuentroQuery.data?.encuentro?.estado === 'REALIZADO');
  const confirmarPropia = useConfirmOwnAttendance(params.encuentroId);
  const confirmarOrganizador = useConfirmOrganizerAttendance(params.encuentroId);

  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  const [cancelarReservaTambien, setCancelarReservaTambien] = useState(false);
  const [seríaTardia, setSeríaTardia] = useState(false);
  const [seleccionChecklist, setSeleccionChecklist] = useState<Record<string, boolean>>({});
  const [conflictosChecklist, setConflictosChecklist] = useState<string[]>([]);

  if (encuentroQuery.isLoading) {
    return (
      <View style={styles.centro} testID="encuentro-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (encuentroQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => encuentroQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (!encuentroQuery.data?.disponible || !encuentroQuery.data.encuentro) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Este encuentro no está disponible.</Text>
      </View>
    );
  }

  const encuentro = encuentroQuery.data.encuentro;
  const esOrganizador = encuentro.organizadorId === usuarioId;
  const yaParticipa = encuentro.participantes.some((p) => p.usuarioId === usuarioId);
  const abierto = encuentro.estado === 'ABIERTO';
  const realizado = encuentro.estado === 'REALIZADO';
  const puedeUnirse = abierto && !yaParticipa && encuentro.cuposRestantes > 0;
  const puedeSalir = abierto && yaParticipa && !esOrganizador;
  const puedeCancelar = abierto && esOrganizador;
  const puedeConvocar = abierto && esOrganizador && encuentroQuery.data.esFuturo;

  const registrosAsistencia = asistenciaQuery.data?.registros ?? [];
  const miRegistro = registrosAsistencia.find((registro) => registro.usuarioId === usuarioId);

  function nombreParticipante(participanteUsuarioId: string): string {
    return encuentro!.participantes.find((p) => p.usuarioId === participanteUsuarioId)?.nombre ?? 'Jugador sin perfil completado';
  }

  function alternarChecklist(participanteUsuarioId: string, asistio: boolean) {
    setSeleccionChecklist((actual) => ({ ...actual, [participanteUsuarioId]: asistio }));
  }

  function guardarChecklist() {
    const registros = Object.entries(seleccionChecklist).map(([usuarioIdSeleccionado, asistio]) => ({ usuarioId: usuarioIdSeleccionado, asistio }));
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
      <Text variant="bodyMedium">Nivel: {encuentro.nivel}</Text>
      <Text variant="bodyMedium" testID="encuentro-estado">
        Estado: {ETIQUETA_ESTADO[encuentro.estado] ?? encuentro.estado}
      </Text>
      <Text variant="bodyMedium">
        Cupos: {encuentro.cuposRestantes}/{encuentro.cupoMaximo}
      </Text>

      {encuentro.estado === 'SUSPENDIDO' ? (
        <Text variant="bodyMedium" style={styles.aviso} testID="encuentro-suspendido">
          El organizador perdió su condición Premium. Este encuentro se reactivará automáticamente
          si la recupera.
        </Text>
      ) : null}

      <View style={styles.organizador} testID="encuentro-organizador">
        {encuentro.organizadorFotoUrl ? (
          <Avatar.Image size={40} source={{ uri: encuentro.organizadorFotoUrl }} />
        ) : (
          <Avatar.Icon size={40} icon="account" />
        )}
        <Button mode="text" onPress={() => verPerfil(encuentro.organizadorId)}>
          {encuentro.organizadorNombre ?? 'Organizador'}
        </Button>
      </View>

      {puedeConvocar ? (
        <Button
          testID="encuentro-convocar"
          mode="outlined"
          onPress={() => navigation.navigate('SentInvitations', { encuentroId: encuentro.id })}
          style={styles.boton}
        >
          Convocar jugadores
        </Button>
      ) : null}

      <Text variant="titleMedium">Participantes</Text>
      <FlatList
        data={encuentro.participantes}
        keyExtractor={(participante) => participante.usuarioId}
        renderItem={({ item }: { item: Participant }) => {
          const registro = registrosAsistencia.find((r) => r.usuarioId === item.usuarioId);
          return (
            <View style={styles.filaParticipante} testID={`participante-${item.usuarioId}`}>
              <Button mode="text" onPress={() => verPerfil(item.usuarioId)}>
                {item.nombre ?? 'Jugador sin perfil completado'}
              </Button>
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
          <View style={styles.centro} testID="asistencia-cargando">
            <ActivityIndicator size="large" />
          </View>
        ) : asistenciaQuery.isError ? (
          <View style={styles.centro}>
            <Text variant="bodyMedium" style={styles.mensaje}>
              No se pudo conectar con el servidor.
            </Text>
            <Button mode="contained" onPress={() => asistenciaQuery.refetch()}>
              Reintentar
            </Button>
          </View>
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

            {!esOrganizador && miRegistro && miRegistro.confirmadoJugador === null && miRegistro.estadoFinal === 'PENDIENTE' ? (
              <View style={styles.filaBotones}>
                <Button testID="asistencia-confirmar-si" mode="contained" onPress={() => confirmarPropia.mutate(true)} loading={confirmarPropia.isPending} disabled={confirmarPropia.isPending}>
                  Asistí
                </Button>
                <Button testID="asistencia-confirmar-no" onPress={() => confirmarPropia.mutate(false)} loading={confirmarPropia.isPending} disabled={confirmarPropia.isPending}>
                  No asistí
                </Button>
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
                    <View key={registro.usuarioId} style={styles.filaChecklist} testID={`asistencia-checklist-${registro.usuarioId}`}>
                      <Text variant="bodyMedium">{nombreParticipante(registro.usuarioId)}</Text>
                      {inmutable ? (
                        <Text variant="bodySmall">{ETIQUETA_ESTADO_ASISTENCIA[registro.estadoFinal] ?? registro.estadoFinal}</Text>
                      ) : (
                        <View style={styles.filaBotones}>
                          <Button
                            testID={`asistencia-checklist-${registro.usuarioId}-si`}
                            mode={seleccionActual === true ? 'contained' : 'outlined'}
                            onPress={() => alternarChecklist(registro.usuarioId, true)}
                          >
                            Asistió
                          </Button>
                          <Button
                            testID={`asistencia-checklist-${registro.usuarioId}-no`}
                            mode={seleccionActual === false ? 'contained' : 'outlined'}
                            onPress={() => alternarChecklist(registro.usuarioId, false)}
                          >
                            No asistió
                          </Button>
                        </View>
                      )}
                      {tuvoConflicto ? (
                        <Text variant="bodySmall" testID={`asistencia-checklist-${registro.usuarioId}-conflicto`} style={styles.mensajeError}>
                          No se pudo confirmar.
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
                <Button
                  testID="asistencia-checklist-guardar"
                  mode="contained"
                  onPress={guardarChecklist}
                  loading={confirmarOrganizador.isPending}
                  disabled={confirmarOrganizador.isPending || Object.keys(seleccionChecklist).length === 0}
                  style={styles.boton}
                >
                  Guardar asistencia
                </Button>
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
        <Button testID="encuentro-unirse" mode="contained" onPress={() => unirse.mutate()} loading={unirse.isPending} disabled={unirse.isPending} style={styles.boton}>
          Unirse
        </Button>
      ) : null}

      {puedeSalir ? (
        <Button testID="encuentro-salir" mode="outlined" onPress={() => salir.mutate()} loading={salir.isPending} disabled={salir.isPending} style={styles.boton}>
          Salir
        </Button>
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
                <Button testID="encuentro-cancelar-reserva-tambien" onPress={alternarCancelarReserva}>
                  {cancelarReservaTambien ? 'Cancelar también la reserva: Sí' : 'Cancelar también la reserva: No'}
                </Button>
                {cancelarReservaTambien && seríaTardia ? (
                  <Text variant="bodyMedium" style={styles.aviso}>
                    Faltan menos de 2 horas para el inicio: la cancelación de la reserva se marcará como tardía.
                  </Text>
                ) : null}
              </>
            ) : null}
            <View style={styles.filaBotones}>
              <Button onPress={() => setConfirmandoCancelacion(false)}>Volver</Button>
              <Button
                testID="encuentro-confirmar-cancelacion-boton"
                mode="contained"
                onPress={confirmarCancelacion}
                loading={cancelar.isPending}
                disabled={cancelar.isPending}
              >
                Confirmar cancelación
              </Button>
            </View>
          </View>
        ) : (
          <Button testID="encuentro-cancelar" mode="outlined" onPress={iniciarCancelacion} style={styles.boton}>
            Cancelar encuentro
          </Button>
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
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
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
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  boton: {
    marginTop: spacing.md,
  },
});
