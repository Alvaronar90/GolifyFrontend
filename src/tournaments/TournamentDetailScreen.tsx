import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useCancelTournament } from './hooks/useCancelTournament';
import { useStartTournament } from './hooks/useStartTournament';
import { useTournament } from './hooks/useTournament';
import { useWithdrawTeam } from './hooks/useWithdrawTeam';
import type { InscribedTeam } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

const ETIQUETA_ESTADO: Record<string, string> = {
  ABIERTO: 'Abierto',
  SUSPENDIDO: 'Suspendido',
  CANCELADO: 'Cancelado',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
};

const ETIQUETA_FORMATO: Record<string, string> = {
  ELIMINACION_SIMPLE: 'Eliminación simple',
  TODOS_CONTRA_TODOS: 'Todos contra todos',
};

const ESTADOS_CANCELABLES = ['ABIERTO', 'SUSPENDIDO', 'EN_CURSO'];
const ESTADOS_CON_CUADRO = ['EN_CURSO', 'FINALIZADO'];

export function TournamentDetailScreen() {
  const navigationLocal = useNavigation<NativeStackNavigationProp<TournamentsStackParamList, 'TournamentDetail'>>();
  // Sin genérico: además de navegar dentro de TournamentsStack, esta pantalla navega fuera de él
  // (tabs "Perfil"/"Equipos") — mismo patrón que CourtDetailScreen/TeamDetailScreen.
  const navigationCruzada = useNavigation<NavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentDetail'>>();
  const usuarioId = useSessionStore((state) => state.sesion?.usuarioId);

  const torneoQuery = useTournament(params.tournamentId);
  const cancelar = useCancelTournament(params.tournamentId);
  const retirar = useWithdrawTeam(params.tournamentId);
  const iniciar = useStartTournament(params.tournamentId);

  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  const [confirmandoInicio, setConfirmandoInicio] = useState(false);

  if (torneoQuery.isLoading) {
    return (
      <View style={styles.centro} testID="torneo-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (torneoQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => torneoQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (!torneoQuery.data?.disponible || !torneoQuery.data.torneo) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Este torneo no está disponible.</Text>
      </View>
    );
  }

  const torneo = torneoQuery.data.torneo;
  const esOrganizador = torneo.organizadorId === usuarioId;
  const equipoPropioInscrito = torneo.equipos.find((equipo) => equipo.capitanId === usuarioId);
  const puedeEditar = torneo.estado === 'ABIERTO' && esOrganizador;
  const puedeCancelar = ESTADOS_CANCELABLES.includes(torneo.estado) && esOrganizador;
  const puedeRetirar = torneo.estado === 'ABIERTO' && !!equipoPropioInscrito;
  const puedeConvocar = torneo.estado === 'ABIERTO' && esOrganizador;
  const puedeIniciar = torneo.estado === 'ABIERTO' && esOrganizador && torneo.equiposInscritos >= 2;
  const tieneCuadro = ESTADOS_CON_CUADRO.includes(torneo.estado);
  const tieneTabla = tieneCuadro && torneo.formato === 'TODOS_CONTRA_TODOS';

  function verPerfil(participanteUsuarioId: string) {
    navigationCruzada.navigate('Perfil', { screen: 'PlayerProfile', params: { usuarioId: participanteUsuarioId } } as never);
  }

  function verEquipo(equipoId: string) {
    navigationCruzada.navigate('Equipos', { screen: 'TeamDetail', params: { teamId: equipoId } } as never);
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">{torneo.nombre}</Text>
      {torneo.descripcion ? <Text variant="bodyMedium">{torneo.descripcion}</Text> : null}
      <Text variant="bodyMedium">
        {torneo.ciudad}, {torneo.departamento}
      </Text>
      <Text variant="bodyMedium">Inicio: {new Date(torneo.fechaInicio).toLocaleDateString()}</Text>
      <Text variant="bodyMedium" testID="torneo-estado">
        Estado: {ETIQUETA_ESTADO[torneo.estado] ?? torneo.estado}
      </Text>
      <Text variant="bodyMedium" testID="torneo-formato">
        Formato: {ETIQUETA_FORMATO[torneo.formato] ?? torneo.formato}
      </Text>
      <Text variant="bodyMedium">
        Equipos inscritos: {torneo.equiposInscritos}/{torneo.cupoMaximoEquipos}
      </Text>

      {torneo.estado === 'SUSPENDIDO' ? (
        <Text variant="bodyMedium" style={styles.aviso} testID="torneo-suspendido">
          El organizador perdió su condición Premium. Este torneo se reactivará automáticamente si
          la recupera.
        </Text>
      ) : null}

      <View style={styles.organizador} testID="torneo-organizador">
        {torneo.organizadorFotoUrl ? <Avatar.Image size={40} source={{ uri: torneo.organizadorFotoUrl }} /> : <Avatar.Icon size={40} icon="account" />}
        <Button mode="text" onPress={() => verPerfil(torneo.organizadorId)}>
          {torneo.organizadorNombre ?? 'Organizador'}
        </Button>
      </View>

      <View style={styles.filaAcciones}>
        {puedeEditar ? (
          <Button testID="torneo-editar" onPress={() => navigationLocal.navigate('TournamentForm', { tournamentId: torneo.id })}>
            Editar
          </Button>
        ) : null}
        {puedeConvocar ? (
          <Button testID="torneo-convocar" onPress={() => navigationLocal.navigate('TournamentInvitations', { tournamentId: torneo.id })}>
            Convocar equipos
          </Button>
        ) : null}
        {tieneCuadro ? (
          <Button testID="torneo-ver-cuadro" onPress={() => navigationLocal.navigate('TournamentBracket', { tournamentId: torneo.id })}>
            Ver cuadro
          </Button>
        ) : null}
        {tieneTabla ? (
          <Button testID="torneo-ver-tabla" onPress={() => navigationLocal.navigate('TournamentStandings', { tournamentId: torneo.id })}>
            Tabla de posiciones
          </Button>
        ) : null}
      </View>

      <Text variant="titleMedium">Equipos inscritos</Text>
      <FlatList
        data={torneo.equipos}
        keyExtractor={(equipo) => equipo.equipoId}
        renderItem={({ item }: { item: InscribedTeam }) => (
          <View style={styles.filaEquipo} testID={`torneo-equipo-${item.equipoId}`}>
            <Button mode="text" onPress={() => verEquipo(item.equipoId)}>
              {item.nombre}
            </Button>
            <Button mode="text" onPress={() => verPerfil(item.capitanId)}>
              {item.capitanNombre ?? 'Capitán'}
            </Button>
          </View>
        )}
      />

      {retirar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo retirar el equipo. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      {puedeRetirar ? (
        <Button
          testID="torneo-retirar-equipo"
          mode="outlined"
          onPress={() => retirar.mutate(equipoPropioInscrito!.equipoId)}
          loading={retirar.isPending}
          disabled={retirar.isPending}
          style={styles.boton}
        >
          Retirar mi equipo
        </Button>
      ) : null}

      {iniciar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorIniciar(iniciar.error)}
        </Text>
      ) : null}

      {puedeIniciar ? (
        confirmandoInicio ? (
          <View style={styles.confirmacion} testID="torneo-confirmar-inicio">
            <Text variant="bodyMedium">
              Al iniciar el torneo se sortea el cuadro y ya no se admiten nuevas inscripciones ni
              retiros de equipo. ¿Confirmás que querés iniciarlo?
            </Text>
            <View style={styles.filaBotones}>
              <Button onPress={() => setConfirmandoInicio(false)}>Volver</Button>
              <Button testID="torneo-confirmar-inicio-boton" mode="contained" onPress={() => iniciar.mutate()} loading={iniciar.isPending} disabled={iniciar.isPending}>
                Confirmar inicio
              </Button>
            </View>
          </View>
        ) : (
          <Button testID="torneo-iniciar" mode="outlined" onPress={() => setConfirmandoInicio(true)} style={styles.boton}>
            Iniciar torneo
          </Button>
        )
      ) : null}

      {cancelar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorCancelar(cancelar.error)}
        </Text>
      ) : null}

      {puedeCancelar ? (
        confirmandoCancelacion ? (
          <View style={styles.confirmacion} testID="torneo-confirmar-cancelacion">
            <Text variant="bodyMedium">¿Confirmás que querés cancelar este torneo?</Text>
            <View style={styles.filaBotones}>
              <Button onPress={() => setConfirmandoCancelacion(false)}>Volver</Button>
              <Button testID="torneo-confirmar-cancelacion-boton" mode="contained" onPress={() => cancelar.mutate()} loading={cancelar.isPending} disabled={cancelar.isPending}>
                Confirmar cancelación
              </Button>
            </View>
          </View>
        ) : (
          <Button testID="torneo-cancelar" mode="outlined" onPress={() => setConfirmandoCancelacion(true)} style={styles.boton}>
            Cancelar torneo
          </Button>
        )
      ) : null}
    </View>
  );
}

function mensajeErrorCancelar(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Este torneo ya no se puede cancelar.';
  }
  return 'No se pudo cancelar el torneo. Revisá tu conexión e intentá de nuevo.';
}

function mensajeErrorIniciar(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Se necesitan al menos 2 equipos inscritos, o el torneo ya no está abierto.';
  }
  return 'No se pudo iniciar el torneo. Revisá tu conexión e intentá de nuevo.';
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
  filaAcciones: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  filaEquipo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
