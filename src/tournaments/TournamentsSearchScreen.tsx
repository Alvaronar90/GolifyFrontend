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
import { useTournamentsSearch } from './hooks/useTournamentsSearch';
import type { Tournament } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

const ETIQUETA_FORMATO: Record<string, string> = {
  ELIMINACION_SIMPLE: 'Eliminación simple',
  TODOS_CONTRA_TODOS: 'Todos contra todos',
};

/** Mismo criterio de gating que TeamsSearchScreen: "Crear torneo" solo con Premium activo, el 403
 * del backend sigue siendo la verificación real. */
export function TournamentsSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList>>();
  const [ciudad, setCiudad] = useState<string | undefined>(undefined);

  const suscripcion = useMySubscription();
  const busqueda = useTournamentsSearch(ciudad);
  const torneos = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      {suscripcion.data?.tienePremium ? (
        <AppButton
          variant="primary"
          testID="torneos-crear"
          onPress={() => navigation.navigate('TournamentForm', {})}
          style={styles.botonCrear}
        >
          Crear torneo
        </AppButton>
      ) : null}
      <AppButton variant="ghost" onPress={() => navigation.navigate('MyTournaments')} style={styles.botonCrear}>
        Mis torneos
      </AppButton>

      <SegmentedButtons
        value={ciudad ?? 'TODAS'}
        onValueChange={(valor) => setCiudad(valor === 'TODAS' ? undefined : valor)}
        buttons={[{ value: 'TODAS', label: 'Todas' }, ...CIUDADES_DISPONIBLES.map((opcion) => ({ value: opcion.ciudad, label: opcion.ciudad }))]}
        style={styles.filtro}
      />

      {busqueda.isLoading ? (
        <LoadingState testID="torneos-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : torneos.length === 0 ? (
        <EmptyState testID="torneos-vacio" message="No hay torneos disponibles con ese filtro." />
      ) : (
        <FlatList
          data={torneos}
          keyExtractor={(torneo) => torneo.id}
          renderItem={({ item }: { item: Tournament }) => (
            <AppButton
              variant="outline"
              testID={`torneo-item-${item.id}`}
              onPress={() => navigation.navigate('TournamentDetail', { tournamentId: item.id })}
              style={styles.item}
            >
              {`${item.nombre} — ${item.ciudad} — ${ETIQUETA_FORMATO[item.formato] ?? item.formato}`}
            </AppButton>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="torneos-cargar-mas"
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
