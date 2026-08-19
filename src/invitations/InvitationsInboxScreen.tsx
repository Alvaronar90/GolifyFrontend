import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, SegmentedButtons, Text } from 'react-native-paper';

import { useMyTeams } from '../teams/hooks/useMyTeams';
import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useAcceptInvitation } from './hooks/useAcceptInvitation';
import { useInvitationsInbox } from './hooks/useInvitationsInbox';
import { useRejectInvitation } from './hooks/useRejectInvitation';
import type { EstadoInvitacion, Invitation } from './api/types';

type FiltroEstado = EstadoInvitacion | 'TODOS';

/** Bandeja del receptor. Renderiza el objetivo genéricamente por tipoObjetivo (D1 de design.md de
 * add-invitations-core) — el switch ya absorbió EQUIPO y ahora TORNEO sin reescribir la pantalla. */
export function InvitationsInboxScreen() {
  // Sin genérico: navega tanto dentro de este stack (PlayerProfile) como fuera de él (MatchDetail,
  // TeamDetail, TournamentDetail en otras tabs) — mismo patrón que CourtDetailScreen.
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [filtro, setFiltro] = useState<FiltroEstado>('TODOS');
  // D2 de design.md de add-tournaments-core: aceptar una invitación TORNEO exige elegir uno de los
  // equipos propios ACTIVO del que el usuario es capitán antes de confirmar.
  const [aceptandoTorneoId, setAceptandoTorneoId] = useState<string | null>(null);

  const bandeja = useInvitationsInbox(filtro === 'TODOS' ? undefined : filtro);
  const aceptar = useAcceptInvitation();
  const rechazar = useRejectInvitation();
  const misEquipos = useMyTeams();

  const invitaciones = bandeja.data?.pages.flatMap((pagina) => pagina.items) ?? [];
  const equiposPropiosActivos = (misEquipos.data?.items ?? []).filter((mi) => mi.relacion === 'CAPITAN' && mi.equipo.estado === 'ACTIVO');

  function irAlObjetivo(invitacion: Invitation) {
    switch (invitacion.tipoObjetivo) {
      case 'ENCUENTRO':
        navigation.navigate('Encuentros', { screen: 'MatchDetail', params: { encuentroId: invitacion.objetivoId } } as never);
        break;
      case 'EQUIPO':
        navigation.navigate('Equipos', { screen: 'TeamDetail', params: { teamId: invitacion.objetivoId } } as never);
        break;
      case 'TORNEO':
        navigation.navigate('Torneos', { screen: 'TournamentDetail', params: { tournamentId: invitacion.objetivoId } } as never);
        break;
    }
  }

  function etiquetaObjetivo(tipoObjetivo: Invitation['tipoObjetivo']): string {
    if (tipoObjetivo === 'EQUIPO') {
      return 'Ir al equipo';
    }
    if (tipoObjetivo === 'TORNEO') {
      return 'Ir al torneo';
    }
    return 'Ir al encuentro';
  }

  function iniciarAceptacion(invitacion: Invitation) {
    if (invitacion.tipoObjetivo === 'TORNEO') {
      setAceptandoTorneoId(invitacion.id);
      return;
    }
    aceptar.mutate({ id: invitacion.id });
  }

  function confirmarAceptacionTorneo(invitacionId: string, equipoId: string) {
    aceptar.mutate({ id: invitacionId, equipoId });
    setAceptandoTorneoId(null);
  }

  function verPerfil(usuarioId: string) {
    navigation.navigate('PlayerProfile', { usuarioId } as never);
  }

  return (
    <View style={styles.container}>
      <SegmentedButtons
        value={filtro}
        onValueChange={(valor) => setFiltro(valor as FiltroEstado)}
        buttons={[
          { value: 'TODOS', label: 'Todas' },
          { value: 'PENDIENTE', label: 'Pendientes' },
          { value: 'ACEPTADA', label: 'Aceptadas' },
          { value: 'RECHAZADA', label: 'Rechazadas' },
        ]}
        style={styles.filtro}
      />

      {(aceptar.isError || rechazar.isError) && (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorAccion(aceptar.error ?? rechazar.error)}
        </Text>
      )}

      {bandeja.isLoading ? (
        <View style={styles.centro} testID="invitaciones-cargando">
          <ActivityIndicator size="large" />
        </View>
      ) : bandeja.isError ? (
        <View style={styles.centro}>
          <Text variant="bodyMedium" style={styles.mensaje}>
            No se pudo conectar con el servidor.
          </Text>
          <Button mode="contained" onPress={() => bandeja.refetch()}>
            Reintentar
          </Button>
        </View>
      ) : invitaciones.length === 0 ? (
        <View style={styles.centro} testID="invitaciones-vacio">
          <Text variant="bodyMedium">No tenés invitaciones {filtro === 'TODOS' ? '' : 'en este estado'}.</Text>
        </View>
      ) : (
        <FlatList
          data={invitaciones}
          keyExtractor={(invitacion) => invitacion.id}
          renderItem={({ item }: { item: Invitation }) => (
            <Card testID={`invitacion-${item.id}`} style={styles.tarjeta}>
              <View style={styles.filaEmisor}>
                {item.emisorFotoUrl ? <Avatar.Image size={40} source={{ uri: item.emisorFotoUrl }} /> : <Avatar.Icon size={40} icon="account" />}
                <Button mode="text" onPress={() => verPerfil(item.emisorId)}>
                  {item.emisorNombre ?? 'Jugador sin perfil completado'}
                </Button>
              </View>
              <Text variant="bodySmall" style={styles.estado}>
                {item.estado}
              </Text>

              {aceptandoTorneoId === item.id ? (
                <View style={styles.selectorEquipo} testID={`invitacion-elegir-equipo-${item.id}`}>
                  <Text variant="bodySmall">Elegí el equipo que inscribís:</Text>
                  {equiposPropiosActivos.length === 0 ? (
                    <Text variant="bodySmall">No capitaneás ningún equipo activo.</Text>
                  ) : (
                    equiposPropiosActivos.map((mi) => (
                      <Button key={mi.equipo.id} testID={`invitacion-equipo-${item.id}-${mi.equipo.id}`} onPress={() => confirmarAceptacionTorneo(item.id, mi.equipo.id)}>
                        {mi.equipo.nombre}
                      </Button>
                    ))
                  )}
                  <Button onPress={() => setAceptandoTorneoId(null)}>Cancelar</Button>
                </View>
              ) : null}

              <Card.Actions>
                <Button onPress={() => irAlObjetivo(item)}>{etiquetaObjetivo(item.tipoObjetivo)}</Button>
                {item.estado === 'PENDIENTE' ? (
                  <>
                    <Button testID={`invitacion-rechazar-${item.id}`} onPress={() => rechazar.mutate(item.id)} loading={rechazar.isPending} disabled={rechazar.isPending || aceptar.isPending}>
                      Rechazar
                    </Button>
                    <Button
                      testID={`invitacion-aceptar-${item.id}`}
                      mode="contained"
                      onPress={() => iniciarAceptacion(item)}
                      loading={aceptar.isPending}
                      disabled={aceptar.isPending || rechazar.isPending}
                    >
                      Aceptar
                    </Button>
                  </>
                ) : null}
              </Card.Actions>
            </Card>
          )}
          ListFooterComponent={
            bandeja.hasNextPage ? (
              <Button testID="invitaciones-cargar-mas" mode="outlined" onPress={() => bandeja.fetchNextPage()} loading={bandeja.isFetchingNextPage}>
                Cargar más
              </Button>
            ) : null
          }
        />
      )}
    </View>
  );
}

function mensajeErrorAccion(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      return 'Elegí un equipo antes de continuar.';
    }
    if (error.status === 403) {
      return 'Tenés que elegir un equipo que capitanees.';
    }
    if (error.status === 409) {
      return 'Esta invitación sigue pendiente — podés reintentar si se libera cupo.';
    }
  }
  return 'No se pudo completar la acción. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  filtro: {
    marginBottom: spacing.md,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  filaEmisor: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
  },
  estado: {
    paddingHorizontal: spacing.md,
  },
  selectorEquipo: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
