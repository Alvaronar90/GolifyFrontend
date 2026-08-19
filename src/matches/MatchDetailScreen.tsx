import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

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

  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  const [cancelarReservaTambien, setCancelarReservaTambien] = useState(false);
  const [seríaTardia, setSeríaTardia] = useState(false);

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
  const puedeUnirse = abierto && !yaParticipa && encuentro.cuposRestantes > 0;
  const puedeSalir = abierto && yaParticipa && !esOrganizador;
  const puedeCancelar = abierto && esOrganizador;
  const puedeConvocar = abierto && esOrganizador && encuentroQuery.data.esFuturo;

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
        renderItem={({ item }: { item: Participant }) => (
          <Button mode="text" onPress={() => verPerfil(item.usuarioId)}>
            {item.nombre ?? 'Jugador sin perfil completado'}
          </Button>
        )}
      />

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
