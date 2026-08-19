import { RouteProp, useRoute } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useTournamentStandings } from './hooks/useTournamentStandings';
import type { StandingsEntry } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

export function TournamentStandingsScreen() {
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentStandings'>>();
  const tablaQuery = useTournamentStandings(params.tournamentId);

  if (tablaQuery.isLoading) {
    return (
      <View style={styles.centro} testID="tabla-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (tablaQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => tablaQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const equipos = tablaQuery.data?.items ?? [];

  return (
    <FlatList
      data={equipos}
      keyExtractor={(equipo) => equipo.equipoId}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: StandingsEntry }) => (
        <Card testID={`tabla-equipo-${item.equipoId}`} style={styles.tarjeta}>
          <Card.Title title={item.equipoNombre} subtitle={`${item.puntos} pts`} />
          <Card.Content>
            <Text variant="bodySmall">
              PJ {item.partidosJugados} · G {item.ganados} · E {item.empatados} · P {item.perdidos}
            </Text>
            <Text variant="bodySmall">
              GF {item.golesFavor} · GC {item.golesContra} · DIF {item.diferencia}
            </Text>
          </Card.Content>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  lista: {
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
