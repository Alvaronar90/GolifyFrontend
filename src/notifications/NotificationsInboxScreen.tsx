import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, SegmentedButtons, Text } from 'react-native-paper';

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
        <View style={styles.centro} testID="notificaciones-cargando">
          <ActivityIndicator size="large" />
        </View>
      ) : bandeja.isError ? (
        <View style={styles.centro}>
          <Text variant="bodyMedium" style={styles.mensaje}>
            No se pudo conectar con el servidor.
          </Text>
          <Button mode="contained" onPress={() => bandeja.refetch()}>
            Reintentar
          </Button>
        </View>
      ) : notificaciones.length === 0 ? (
        <View style={styles.centro} testID="notificaciones-vacio">
          <Text variant="bodyMedium">No tenés notificaciones.</Text>
        </View>
      ) : (
        <FlatList
          data={notificaciones}
          keyExtractor={(notificacion) => notificacion.id}
          renderItem={({ item }: { item: Notification }) => (
            <Card testID={`notificacion-${item.id}`} style={[styles.tarjeta, !item.leida && styles.tarjetaNoLeida]} onPress={() => abrirNotificacion(item)}>
              <Card.Content>
                <Text variant="bodyMedium">{item.mensaje}</Text>
                <Text variant="bodySmall" testID={`notificacion-${item.id}-fecha`}>
                  {new Date(item.creadoEn).toLocaleString()}
                </Text>
                {!item.leida ? (
                  <Text variant="bodySmall" testID={`notificacion-${item.id}-no-leida`}>
                    No leída
                  </Text>
                ) : null}
              </Card.Content>
            </Card>
          )}
          ListFooterComponent={
            bandeja.hasNextPage ? (
              <Button testID="notificaciones-cargar-mas" mode="outlined" onPress={() => bandeja.fetchNextPage()} loading={bandeja.isFetchingNextPage}>
                Cargar más
              </Button>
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
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  tarjetaNoLeida: {
    borderLeftWidth: 4,
    borderLeftColor: '#6750A4',
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
