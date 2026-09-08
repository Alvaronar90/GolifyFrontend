import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useActivationRequestsAdmin } from './hooks/useActivationRequestsAdmin';
import { useApproveActivationRequest } from './hooks/useApproveActivationRequest';
import { useRejectActivationRequest } from './hooks/useRejectActivationRequest';
import type { ActivationRequestListItem } from './api/types';

interface SolicitudItemProps {
  item: ActivationRequestListItem;
}

function SolicitudItem({ item }: SolicitudItemProps) {
  const aprobar = useApproveActivationRequest();
  const rechazar = useRejectActivationRequest();
  const cargando = aprobar.isPending || rechazar.isPending;

  return (
    <AppCard testID={`solicitud-activacion-${item.id}`} style={styles.tarjeta}>
      <AppCard.Title title={item.canchaNombre} subtitle={item.duenoNombre ?? item.duenoUsuarioId} />
      <AppCard.Actions>
        <AppButton
          variant="primary"
          testID={`solicitud-activacion-${item.id}-aprobar`}
          onPress={() => aprobar.mutate(item.id)}
          loading={aprobar.isPending}
          disabled={cargando}
        >
          Aprobar
        </AppButton>
        <AppButton
          variant="danger"
          testID={`solicitud-activacion-${item.id}-rechazar`}
          onPress={() => rechazar.mutate(item.id)}
          loading={rechazar.isPending}
          disabled={cargando}
        >
          Rechazar
        </AppButton>
      </AppCard.Actions>
    </AppCard>
  );
}

/** Mismo patrón que CourtOwnerApplicationsAdminScreen (add-court-owner-approval), aplicado a
 * solicitudes de activación de cancha en vez de solicitudes de dueño. */
export function CourtActivationRequestsAdminScreen() {
  const solicitudes = useActivationRequestsAdmin('PENDIENTE');

  if (solicitudes.isLoading) {
    return <LoadingState testID="solicitudes-activacion-cargando" />;
  }

  if (solicitudes.isError) {
    return <ErrorState onRetry={() => solicitudes.refetch()} />;
  }

  const items = solicitudes.data?.items ?? [];

  if (items.length === 0) {
    return <EmptyState testID="solicitudes-activacion-vacio" message="No hay solicitudes de activación pendientes." />;
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Solicitudes de activación de cancha
      </Text>
      <FlatList data={items} keyExtractor={(item) => item.id} renderItem={({ item }) => <SolicitudItem item={item} />} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  titulo: {
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
