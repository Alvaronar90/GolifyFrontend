import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { FlatList, StyleSheet } from 'react-native';

import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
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
    return <LoadingState testID="mis-torneos-cargando" />;
  }

  if (misTorneos.isError) {
    return <ErrorState onRetry={() => misTorneos.refetch()} />;
  }

  const items = misTorneos.data?.items ?? [];

  if (items.length === 0) {
    return <EmptyState testID="mis-torneos-vacio" message="Todavía no organizás ningún torneo." />;
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(torneo) => torneo.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: Tournament }) => (
        <AppCard
          testID={`mi-torneo-${item.id}`}
          style={styles.tarjeta}
          onPress={() => navigation.navigate('TournamentDetail', { tournamentId: item.id })}
        >
          <AppCard.Title title={item.nombre} subtitle={`${item.ciudad} — ${ETIQUETA_FORMATO[item.formato] ?? item.formato}`} />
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
