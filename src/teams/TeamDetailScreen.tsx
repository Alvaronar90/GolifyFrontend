import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Text } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useDisbandTeam } from './hooks/useDisbandTeam';
import { useExpelMember } from './hooks/useExpelMember';
import { useLeaveTeam } from './hooks/useLeaveTeam';
import { useTeam } from './hooks/useTeam';
import type { TeamMember } from './api/types';
import type { TeamsStackParamList } from './TeamsStack';

export function TeamDetailScreen() {
  const navigationLocal = useNavigation<NativeStackNavigationProp<TeamsStackParamList, 'TeamDetail'>>();
  // Sin genérico: además de navegar dentro de TeamsStack, esta pantalla navega fuera de él (tab
  // "Perfil") para ver el perfil de un miembro — mismo patrón que CourtDetailScreen.
  const navigationCruzada = useNavigation<NavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<TeamsStackParamList, 'TeamDetail'>>();
  const usuarioId = useSessionStore((state) => state.sesion?.usuarioId);

  const equipoQuery = useTeam(params.teamId);
  const salir = useLeaveTeam(params.teamId);
  const expulsar = useExpelMember(params.teamId);
  const disolver = useDisbandTeam(params.teamId);

  const [confirmandoDisolucion, setConfirmandoDisolucion] = useState(false);

  if (equipoQuery.isLoading) {
    return <LoadingState testID="equipo-cargando" />;
  }

  if (equipoQuery.isError) {
    return <ErrorState onRetry={() => equipoQuery.refetch()} />;
  }

  if (!equipoQuery.data?.disponible || !equipoQuery.data.equipo) {
    return <EmptyState message="Este equipo no está disponible." />;
  }

  const { equipo, miembros } = equipoQuery.data.equipo;
  const esCapitan = equipo.capitanId === usuarioId;
  const activo = equipo.estado === 'ACTIVO';
  const puedeSalir = activo && !esCapitan && miembros.some((m) => m.usuarioId === usuarioId);

  function verPerfil(participanteUsuarioId: string) {
    navigationCruzada.navigate('Perfil', { screen: 'PlayerProfile', params: { usuarioId: participanteUsuarioId } } as never);
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">{equipo.nombre}</Text>
      {equipo.descripcion ? <Text variant="bodyMedium">{equipo.descripcion}</Text> : null}
      <Text variant="bodyMedium">
        {equipo.ciudad}, {equipo.departamento}
      </Text>
      <Text variant="bodyMedium" testID="equipo-estado">
        Estado: {equipo.estado === 'ACTIVO' ? 'Activo' : 'Disuelto'}
      </Text>

      <View style={styles.capitan} testID="equipo-capitan">
        {equipo.capitanFotoUrl ? <Avatar.Image size={40} source={{ uri: equipo.capitanFotoUrl }} /> : <Avatar.Icon size={40} icon="account" />}
        <AppButton variant="ghost" onPress={() => verPerfil(equipo.capitanId)}>
          {equipo.capitanNombre ?? 'Capitán'}
        </AppButton>
      </View>

      {activo && esCapitan ? (
        <View style={styles.filaAcciones}>
          <AppButton variant="ghost" testID="equipo-editar" onPress={() => navigationLocal.navigate('TeamForm', { teamId: equipo.id })}>
            Editar
          </AppButton>
          <AppButton
            variant="ghost"
            testID="equipo-invitar"
            onPress={() => navigationLocal.navigate('TeamInvitations', { teamId: equipo.id })}
          >
            Invitar miembros
          </AppButton>
        </View>
      ) : null}

      <Text variant="titleMedium">Miembros</Text>
      {(expulsar.isError || salir.isError) && (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo completar la acción. Revisá tu conexión e intentá de nuevo.
        </Text>
      )}
      <FlatList
        data={miembros}
        keyExtractor={(miembro) => miembro.usuarioId}
        renderItem={({ item }: { item: TeamMember }) => (
          <View style={styles.filaMiembro} testID={`miembro-${item.usuarioId}`}>
            <AppButton variant="ghost" onPress={() => verPerfil(item.usuarioId)}>
              {item.nombre ?? 'Jugador sin perfil completado'} {item.rol === 'CAPITAN' ? '(capitán)' : ''}
            </AppButton>
            {activo && esCapitan && item.usuarioId !== usuarioId ? (
              <AppButton
                variant="danger"
                testID={`miembro-expulsar-${item.usuarioId}`}
                onPress={() => expulsar.mutate(item.usuarioId)}
                loading={expulsar.isPending}
                disabled={expulsar.isPending}
              >
                Expulsar
              </AppButton>
            ) : null}
          </View>
        )}
      />

      {puedeSalir ? (
        <AppButton
          variant="outline"
          testID="equipo-salir"
          onPress={() => salir.mutate()}
          loading={salir.isPending}
          disabled={salir.isPending}
          style={styles.boton}
        >
          Salir del equipo
        </AppButton>
      ) : null}

      {disolver.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorDisolver(disolver.error)}
        </Text>
      ) : null}

      {activo && esCapitan ? (
        confirmandoDisolucion ? (
          <View style={styles.confirmacion} testID="equipo-confirmar-disolucion">
            <Text variant="bodyMedium">¿Confirmás que querés disolver este equipo? Esta acción no se puede deshacer.</Text>
            <View style={styles.filaBotones}>
              <AppButton variant="ghost" onPress={() => setConfirmandoDisolucion(false)}>
                Volver
              </AppButton>
              <AppButton
                variant="danger"
                testID="equipo-confirmar-disolucion-boton"
                onPress={() => disolver.mutate()}
                loading={disolver.isPending}
                disabled={disolver.isPending}
              >
                Confirmar disolución
              </AppButton>
            </View>
          </View>
        ) : (
          <AppButton variant="outline" testID="equipo-disolver" onPress={() => setConfirmandoDisolucion(true)} style={styles.boton}>
            Disolver equipo
          </AppButton>
        )
      ) : null}
    </View>
  );
}

function mensajeErrorDisolver(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Este equipo ya estaba disuelto.';
  }
  return 'No se pudo disolver el equipo. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  capitan: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  filaAcciones: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  filaMiembro: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
