import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useTournament } from './hooks/useTournament';
import { useTournamentMatches } from './hooks/useTournamentMatches';
import type { Match } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

function formatearHorario(match: Match): string | null {
  if (!match.canchaId || !match.inicio || !match.fin) {
    return null;
  }
  const inicio = new Date(match.inicio);
  const fin = new Date(match.fin);
  const mismoDia = inicio.toDateString() === fin.toDateString();
  const horaFin = fin.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${inicio.toLocaleDateString()} ${inicio.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${mismoDia ? '' : fin.toLocaleDateString() + ' '}${horaFin}`;
}

/** Cuadro/calendario sin diagrama gráfico (D1 de design.md): secciones verticales por ronda para
 * eliminación simple, lista plana para todos contra todos — legible sin scroll horizontal. */
export function TournamentBracketScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList, 'TournamentBracket'>>();
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentBracket'>>();
  const usuarioId = useSessionStore((state) => state.sesion?.usuarioId);

  const torneoQuery = useTournament(params.tournamentId);
  const partidosQuery = useTournamentMatches(params.tournamentId);

  if (torneoQuery.isLoading || partidosQuery.isLoading) {
    return <LoadingState testID="cuadro-cargando" />;
  }

  if (torneoQuery.isError || partidosQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          torneoQuery.refetch();
          partidosQuery.refetch();
        }}
      />
    );
  }

  if (!torneoQuery.data?.disponible || !torneoQuery.data.torneo) {
    return <EmptyState message="Este torneo no está disponible." />;
  }

  const torneo = torneoQuery.data.torneo;
  const esOrganizador = torneo.organizadorId === usuarioId;
  const partidos = partidosQuery.data?.items ?? [];

  if (partidos.length === 0) {
    return <EmptyState testID="cuadro-vacio" message="Este torneo todavía no inició." />;
  }

  function puedeCargarResultado(partido: Match): boolean {
    return torneo.estado === 'EN_CURSO' && esOrganizador && partido.estado === 'PENDIENTE' && !!partido.equipoAId && !!partido.equipoBId;
  }

  function abrirPartido(partido: Match) {
    if (puedeCargarResultado(partido)) {
      navigation.navigate('MatchResult', { tournamentId: params.tournamentId, partidoId: partido.id });
    }
  }

  function abrirHorario(partido: Match) {
    navigation.navigate('MatchSchedule', { tournamentId: params.tournamentId, partidoId: partido.id });
  }

  function tarjetaPartido(partido: Match) {
    const operable = puedeCargarResultado(partido);
    const horario = formatearHorario(partido);
    return (
      <AppCard key={partido.id} testID={`cuadro-partido-${partido.id}`} style={styles.tarjeta} onPress={operable ? () => abrirPartido(partido) : undefined}>
        <AppCard.Content>
          <Text variant="bodyMedium">{partido.equipoANombre ?? 'Por definir'}</Text>
          <Text variant="bodySmall">vs</Text>
          <Text variant="bodyMedium">{partido.equipoBNombre ?? 'Por definir'}</Text>
          {partido.estado !== 'PENDIENTE' ? (
            <Text variant="bodySmall" testID={`cuadro-partido-${partido.id}-marcador`}>
              {partido.estado === 'BYE' ? 'BYE' : `${partido.golesEquipoA} - ${partido.golesEquipoB}`}
              {partido.ganadorEquipoNombre ? ` (gana ${partido.ganadorEquipoNombre})` : ''}
            </Text>
          ) : operable ? (
            <Text variant="bodySmall" style={styles.aviso}>
              Tocá para cargar el resultado
            </Text>
          ) : null}
          {horario ? (
            <Text variant="bodySmall" testID={`cuadro-partido-${partido.id}-horario`}>
              {horario}
            </Text>
          ) : null}
          {operable ? (
            <AppButton
              variant="ghost"
              testID={`cuadro-partido-${partido.id}-asignar-horario`}
              onPress={() => abrirHorario(partido)}
            >
              {horario ? 'Editar horario' : 'Asignar horario'}
            </AppButton>
          ) : null}
        </AppCard.Content>
      </AppCard>
    );
  }

  if (torneo.formato === 'TODOS_CONTRA_TODOS') {
    return (
      <ScrollView contentContainerStyle={styles.container} testID="cuadro-calendario">
        {partidos.map(tarjetaPartido)}
      </ScrollView>
    );
  }

  const rondas = new Map<number, Match[]>();
  for (const partido of partidos) {
    const lista = rondas.get(partido.ronda) ?? [];
    lista.push(partido);
    rondas.set(partido.ronda, lista);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} testID="cuadro-eliminacion">
      {[...rondas.entries()]
        .sort(([a], [b]) => a - b)
        .map(([ronda, partidosDeRonda]) => (
          <View key={ronda} style={styles.ronda}>
            <Text variant="titleMedium">Ronda {ronda}</Text>
            {partidosDeRonda.map(tarjetaPartido)}
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  ronda: {
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginTop: spacing.sm,
  },
  aviso: {
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
});
