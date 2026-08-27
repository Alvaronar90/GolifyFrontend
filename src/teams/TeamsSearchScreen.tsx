import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

import { CIUDADES_DISPONIBLES } from '../shared/catalog';
import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMySubscription } from '../subscriptions/hooks/useMySubscription';
import { useTeamsSearch } from './hooks/useTeamsSearch';
import type { Team } from './api/types';
import type { TeamsStackParamList } from './TeamsStack';

/** D1 de design.md: "Crear equipo" solo se muestra con Premium activo — el 403 del backend sigue
 * siendo la verificación real. */
export function TeamsSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TeamsStackParamList>>();
  const [ciudad, setCiudad] = useState<string | undefined>(undefined);

  const suscripcion = useMySubscription();
  const busqueda = useTeamsSearch(ciudad);
  const equipos = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      {suscripcion.data?.tienePremium ? (
        <AppButton
          variant="primary"
          testID="equipos-crear"
          onPress={() => navigation.navigate('TeamForm', {})}
          style={styles.botonCrear}
        >
          Crear equipo
        </AppButton>
      ) : null}
      <AppButton variant="ghost" onPress={() => navigation.navigate('MyTeams')} style={styles.botonCrear}>
        Mis equipos
      </AppButton>

      <SegmentedButtons
        value={ciudad ?? 'TODAS'}
        onValueChange={(valor) => setCiudad(valor === 'TODAS' ? undefined : valor)}
        buttons={[
          { value: 'TODAS', label: 'Todas' },
          ...CIUDADES_DISPONIBLES.map((opcion) => ({ value: opcion.ciudad, label: opcion.ciudad })),
        ]}
        style={styles.filtro}
      />

      {busqueda.isLoading ? (
        <LoadingState testID="equipos-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : equipos.length === 0 ? (
        <EmptyState testID="equipos-vacio" message="No hay equipos disponibles con ese filtro." />
      ) : (
        <FlatList
          data={equipos}
          keyExtractor={(equipo) => equipo.id}
          renderItem={({ item }: { item: Team }) => (
            <AppButton
              variant="outline"
              testID={`equipo-item-${item.id}`}
              onPress={() => navigation.navigate('TeamDetail', { teamId: item.id })}
              style={styles.item}
            >
              {`${item.nombre} — ${item.ciudad}`}
            </AppButton>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="equipos-cargar-mas"
                onPress={() => busqueda.fetchNextPage()}
                loading={busqueda.isFetchingNextPage}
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
  botonCrear: {
    marginBottom: spacing.md,
  },
  filtro: {
    marginBottom: spacing.md,
  },
  item: {
    marginBottom: spacing.sm,
  },
});
