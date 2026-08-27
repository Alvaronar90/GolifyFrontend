import { RouteProp, useRoute } from '@react-navigation/native';
import { FlatList, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { AppCard } from '../shared/components/Card';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useTournamentStandings } from './hooks/useTournamentStandings';
import type { StandingsEntry } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

export function TournamentStandingsScreen() {
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentStandings'>>();
  const tablaQuery = useTournamentStandings(params.tournamentId);

  if (tablaQuery.isLoading) {
    return <LoadingState testID="tabla-cargando" />;
  }

  if (tablaQuery.isError) {
    return <ErrorState onRetry={() => tablaQuery.refetch()} />;
  }

  const equipos = tablaQuery.data?.items ?? [];

  return (
    <FlatList
      data={equipos}
      keyExtractor={(equipo) => equipo.equipoId}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: StandingsEntry }) => (
        <AppCard testID={`tabla-equipo-${item.equipoId}`} style={styles.tarjeta}>
          <AppCard.Title title={item.equipoNombre} subtitle={`${item.puntos} pts`} />
          <AppCard.Content>
            <Text variant="bodySmall">
              PJ {item.partidosJugados} · G {item.ganados} · E {item.empatados} · P {item.perdidos}
            </Text>
            <Text variant="bodySmall">
              GF {item.golesFavor} · GC {item.golesContra} · DIF {item.diferencia}
            </Text>
          </AppCard.Content>
        </AppCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
