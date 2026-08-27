import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text, useTheme } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMarkAsRead } from './hooks/useMarkAsRead';
import { useNotificationsInbox } from './hooks/useNotificationsInbox';
import { resolveNotificationTarget } from './notificationTarget';
import type { Notification } from './api/types';

type Filtro = 'TODAS' | 'NO_LEIDAS';

/** Bandeja in-app. Al tocar un ítem, marca como leída (solo si no lo estaba ya) y navega a su
 * objetivo según el tipo (D1 de design.md) — mismo patrón cross-tab que InvitationsInboxScreen. */
export function NotificationsInboxScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const theme = useTheme();
  const [filtro, setFiltro] = useState<Filtro>('TODAS');

  const bandeja = useNotificationsInbox(filtro === 'NO_LEIDAS' ? false : undefined);
  const marcarLeida = useMarkAsRead();

  const notificaciones = bandeja.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  function abrirNotificacion(notificacion: Notification) {
    if (!notificacion.leida) {
      marcarLeida.mutate(notificacion.id);
    }
    const target = resolveNotificationTarget(notificacion.tipo, notificacion.referenciaId);
    if (target) {
      navigation.navigate(target.tab, { screen: target.screen, params: target.params } as never);
    }
  }

  return (
    <View style={styles.container}>
      <SegmentedButtons
        value={filtro}
        onValueChange={(valor) => setFiltro(valor as Filtro)}
        buttons={[
          { value: 'TODAS', label: 'Todas' },
          { value: 'NO_LEIDAS', label: 'No leídas' },
        ]}
        style={styles.filtro}
      />

      {bandeja.isLoading ? (
        <LoadingState testID="notificaciones-cargando" />
      ) : bandeja.isError ? (
        <ErrorState onRetry={() => bandeja.refetch()} />
      ) : notificaciones.length === 0 ? (
        <EmptyState testID="notificaciones-vacio" message="No tenés notificaciones." />
      ) : (
        <FlatList
          data={notificaciones}
          keyExtractor={(notificacion) => notificacion.id}
          renderItem={({ item }: { item: Notification }) => (
            <AppCard
              testID={`notificacion-${item.id}`}
              style={[styles.tarjeta, !item.leida && { borderLeftWidth: 4, borderLeftColor: theme.colors.secondary }]}
              onPress={() => abrirNotificacion(item)}
            >
              <AppCard.Content>
                <Text variant="bodyMedium">{item.mensaje}</Text>
                <Text variant="bodySmall" testID={`notificacion-${item.id}-fecha`}>
                  {new Date(item.creadoEn).toLocaleString()}
                </Text>
                {!item.leida ? (
                  <Text variant="bodySmall" testID={`notificacion-${item.id}-no-leida`}>
                    No leída
                  </Text>
                ) : null}
              </AppCard.Content>
            </AppCard>
          )}
          ListFooterComponent={
            bandeja.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="notificaciones-cargar-mas"
                onPress={() => bandeja.fetchNextPage()}
                loading={bandeja.isFetchingNextPage}
              >
                Cargar más
              </AppButton>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  filtro: {
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
