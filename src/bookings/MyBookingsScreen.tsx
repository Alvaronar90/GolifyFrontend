import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { FlatList, StyleSheet } from 'react-native';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMyBookings } from './hooks/useMyBookings';
import type { Booking } from './api/types';

/** Mismo patrón de "cargar más" que CourtsSearchScreen de courts. */
export function MyBookingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList>>();
  const historial = useMyBookings();
  const reservas = historial.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  if (historial.isLoading) {
    return <LoadingState testID="reservas-cargando" />;
  }

  if (historial.isError) {
    return <ErrorState onRetry={() => historial.refetch()} />;
  }

  if (reservas.length === 0) {
    return <EmptyState testID="reservas-vacio" message="Todavía no tenés reservas." />;
  }

  return (
    <FlatList
      data={reservas}
      keyExtractor={(reserva) => reserva.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: Booking }) => (
        <AppCard
          testID={`reserva-item-${item.id}`}
          style={styles.tarjeta}
          onPress={() => navigation.navigate('BookingDetail', { reservaId: item.id })}
        >
          <AppCard.Title title={new Date(item.inicio).toLocaleString()} subtitle={item.estado} />
        </AppCard>
      )}
      ListFooterComponent={
        historial.hasNextPage ? (
          <AppButton
            variant="outline"
            testID="reservas-cargar-mas"
            onPress={() => historial.fetchNextPage()}
            loading={historial.isFetchingNextPage}
            style={styles.cargarMas}
          >
            Cargar más
          </AppButton>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  cargarMas: {
    marginTop: spacing.sm,
  },
});
