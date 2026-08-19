import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useMyTournaments } from './hooks/useMyTournaments';
import type { Tournament } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

const ETIQUETA_FORMATO: Record<string, string> = {
  ELIMINACION_SIMPLE: 'Eliminación simple',
  TODOS_CONTRA_TODOS: 'Todos contra todos',
};

export function MyTournamentsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList>>();
  const misTorneos = useMyTournaments();

  if (misTorneos.isLoading) {
    return (
      <View style={styles.centro} testID="mis-torneos-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (misTorneos.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => misTorneos.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const items = misTorneos.data?.items ?? [];

  if (items.length === 0) {
    return (
      <View style={styles.centro} testID="mis-torneos-vacio">
        <Text variant="bodyMedium">Todavía no organizás ningún torneo.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(torneo) => torneo.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: Tournament }) => (
        <Card testID={`mi-torneo-${item.id}`} style={styles.tarjeta} onPress={() => navigation.navigate('TournamentDetail', { tournamentId: item.id })}>
          <Card.Title title={item.nombre} subtitle={`${item.ciudad} — ${ETIQUETA_FORMATO[item.formato] ?? item.formato}`} />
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
