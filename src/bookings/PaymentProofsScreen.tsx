import { RouteProp, useRoute } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Text } from 'react-native-paper';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useConfirmPaymentProof } from './hooks/useConfirmPaymentProof';
import { usePaymentProofs } from './hooks/usePaymentProofs';
import { useRejectPaymentProof } from './hooks/useRejectPaymentProof';
import type { PaymentProof } from './api/types';

/** Panel del dueño — comprobantes pendientes de las reservas de una cancha propia. */
export function PaymentProofsScreen() {
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'PaymentProofs'>>();
  const comprobantes = usePaymentProofs(params.canchaId, 'PENDIENTE');
  const confirmar = useConfirmPaymentProof(params.canchaId);
  const rechazar = useRejectPaymentProof(params.canchaId);

  if (comprobantes.isLoading) {
    return (
      <View style={styles.centro} testID="comprobantes-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (comprobantes.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => comprobantes.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const items = comprobantes.data?.items ?? [];

  async function confirmarComprobante(id: string) {
    try {
      await confirmar.mutateAsync(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        comprobantes.refetch();
      }
    }
  }

  async function rechazarComprobante(id: string) {
    try {
      await rechazar.mutateAsync(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        comprobantes.refetch();
      }
    }
  }

  if (items.length === 0) {
    return (
      <View style={styles.centro} testID="comprobantes-vacio">
        <Text variant="bodyMedium">No hay comprobantes pendientes.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {confirmar.isError || rechazar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(confirmar.error ?? rechazar.error)}
        </Text>
      ) : null}
      <FlatList
        data={items}
        keyExtractor={(comprobante) => comprobante.id}
        renderItem={({ item }: { item: PaymentProof }) => (
          <Card testID={`comprobante-${item.id}`} style={styles.tarjeta}>
            <Card.Title
              title={item.titularNombre ?? 'Jugador sin perfil completado'}
              subtitle={`${item.medioPago}: ${item.referencia}`}
              left={(props) =>
                item.titularFotoUrl ? (
                  <Avatar.Image {...props} source={{ uri: item.titularFotoUrl }} />
                ) : (
                  <Avatar.Icon {...props} icon="account" />
                )
              }
            />
            <Card.Actions>
              <Button
                testID={`comprobante-rechazar-${item.id}`}
                onPress={() => rechazarComprobante(item.id)}
                loading={rechazar.isPending}
                disabled={rechazar.isPending || confirmar.isPending}
              >
                Rechazar
              </Button>
              <Button
                testID={`comprobante-confirmar-${item.id}`}
                mode="contained"
                onPress={() => confirmarComprobante(item.id)}
                loading={confirmar.isPending}
                disabled={confirmar.isPending || rechazar.isPending}
              >
                Confirmar
              </Button>
            </Card.Actions>
          </Card>
        )}
      />
    </View>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Esa reserva ya cambió de estado. La lista se actualizó.';
  }
  return 'No se pudo completar la acción. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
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
  mensajeError: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
