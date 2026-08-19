import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { spacing } from '../shared/theme/theme';
import { useMyBookings } from './hooks/useMyBookings';
import type { Booking } from './api/types';

/** Mismo patrón de "cargar más" que CourtsSearchScreen de courts. */
export function MyBookingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList>>();
  const historial = useMyBookings();
  const reservas = historial.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  if (historial.isLoading) {
    return (
      <View style={styles.centro} testID="reservas-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (historial.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => historial.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (reservas.length === 0) {
    return (
      <View style={styles.centro} testID="reservas-vacio">
        <Text variant="bodyMedium">Todavía no tenés reservas.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={reservas}
      keyExtractor={(reserva) => reserva.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: Booking }) => (
        <Card
          testID={`reserva-item-${item.id}`}
          style={styles.tarjeta}
          onPress={() => navigation.navigate('BookingDetail', { reservaId: item.id })}
        >
          <Card.Title title={new Date(item.inicio).toLocaleString()} subtitle={item.estado} />
        </Card>
      )}
      ListFooterComponent={
        historial.hasNextPage ? (
          <Button
            testID="reservas-cargar-mas"
            mode="outlined"
            onPress={() => historial.fetchNextPage()}
            loading={historial.isFetchingNextPage}
            style={styles.cargarMas}
          >
            Cargar más
          </Button>
        ) : null
      }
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
    gap: spacing.sm,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  cargarMas: {
    marginTop: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
