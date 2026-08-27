import { FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useApproveOwnerApplication } from './hooks/useApproveOwnerApplication';
import { useOwnerApplicationsAdmin } from './hooks/useOwnerApplicationsAdmin';
import { useRejectOwnerApplication } from './hooks/useRejectOwnerApplication';
import type { OwnerApplicationListItem } from './api/types';

interface SolicitudItemProps {
  item: OwnerApplicationListItem;
}

function SolicitudItem({ item }: SolicitudItemProps) {
  const aprobar = useApproveOwnerApplication();
  const rechazar = useRejectOwnerApplication();
  const cargando = aprobar.isPending || rechazar.isPending;

  return (
    <AppCard testID={`solicitud-dueno-${item.usuarioId}`} style={styles.tarjeta}>
      <AppCard.Title
        title={item.nombre ?? 'Sin nombre'}
        subtitle={item.usuarioId}
        left={(props) =>
          item.fotoUrl ? (
            <Avatar.Image {...props} source={{ uri: item.fotoUrl }} />
          ) : (
            <Avatar.Icon {...props} icon="account" />
          )
        }
      />
      <AppCard.Actions>
        <AppButton
          variant="primary"
          testID={`solicitud-dueno-${item.usuarioId}-aprobar`}
          onPress={() => aprobar.mutate(item.usuarioId)}
          loading={aprobar.isPending}
          disabled={cargando}
        >
          Aprobar
        </AppButton>
        <AppButton
          variant="danger"
          testID={`solicitud-dueno-${item.usuarioId}-rechazar`}
          onPress={() => rechazar.mutate(item.usuarioId)}
          loading={rechazar.isPending}
          disabled={cargando}
        >
          Rechazar
        </AppButton>
      </AppCard.Actions>
    </AppCard>
  );
}

/** Pantalla de administración (D3 de design.md de add-court-owner-approval): listado con acción
 * por fila, mismo patrón que MyCourtsScreen usa para sus propias canchas. */
export function CourtOwnerApplicationsAdminScreen() {
  const solicitudes = useOwnerApplicationsAdmin('PENDIENTE');

  if (solicitudes.isLoading) {
    return <LoadingState testID="solicitudes-dueno-cargando" />;
  }

  if (solicitudes.isError) {
    return <ErrorState onRetry={() => solicitudes.refetch()} />;
  }

  const items = solicitudes.data?.items ?? [];

  if (items.length === 0) {
    return <EmptyState testID="solicitudes-dueno-vacio" message="No hay solicitudes pendientes." />;
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Solicitudes de dueño de cancha
      </Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.usuarioId}
        renderItem={({ item }) => <SolicitudItem item={item} />}
      />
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
