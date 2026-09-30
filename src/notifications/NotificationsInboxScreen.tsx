import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Avatar, IconButton, Text, useTheme } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect } from '../shared/components/Select';
import { spacing } from '../shared/theme/theme';
import { useMarkAsRead } from './hooks/useMarkAsRead';
import { useNotificationsInbox } from './hooks/useNotificationsInbox';
import { resolveNotificationTarget } from './notificationTarget';
import type { Notification, TipoNotificacion } from './api/types';

type Filtro = 'TODAS' | 'NO_LEIDAS';

const ICONO_TIPO: Partial<Record<TipoNotificacion, string>> = {
  INVITACION_RECIBIDA: 'email-outline',
  INVITACION_ACEPTADA: 'email-check-outline',
  INVITACION_RECHAZADA: 'email-remove-outline',
  ENCUENTRO_DISPONIBLE: 'soccer',
  ENCUENTRO_CANCELADO: 'calendar-remove',
  EQUIPO_DISUELTO: 'shield-off-outline',
  TORNEO_CANCELADO: 'trophy-broken',
  SUSCRIPCION_ACTIVADA: 'star-circle-outline',
  SUSCRIPCION_VENCIDA: 'star-off-outline',
  RESERVA_CANCELADA: 'calendar-remove-outline',
  RESERVA_DESPLAZADA: 'swap-horizontal',
  COMPROBANTE_CONFIRMADO: 'cash-check',
  COMPROBANTE_RECHAZADO: 'cash-remove',
};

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
      <AppSelect<Filtro>
        testID="notificaciones-filtro"
        label="Mostrar"
        value={filtro}
        onValueChange={setFiltro}
        options={[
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
              <AppCard.Content style={styles.contenido}>
                <Avatar.Icon size={36} icon={ICONO_TIPO[item.tipo] ?? 'bell-outline'} style={styles.icono} />
                <View style={styles.texto}>
                  <Text variant="bodyMedium">{item.mensaje}</Text>
                  <Text variant="bodySmall" testID={`notificacion-${item.id}-fecha`}>
                    {new Date(item.creadoEn).toLocaleString()}
                  </Text>
                  {!item.leida ? (
                    <Text variant="bodySmall" testID={`notificacion-${item.id}-no-leida`}>
                      No leída
                    </Text>
                  ) : null}
                </View>
                {resolveNotificationTarget(item.tipo, item.referenciaId) ? (
                  <IconButton
                    testID={`notificacion-${item.id}-ir`}
                    icon="chevron-right"
                    accessibilityLabel={item.tipo === 'ENCUENTRO_DISPONIBLE' ? 'Ver encuentro' : 'Ver detalle'}
                    onPress={() => abrirNotificacion(item)}
                  />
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
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icono: {
    alignSelf: 'flex-start',
  },
  texto: {
    flex: 1,
  },
});
