import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, SegmentedButtons, Text } from 'react-native-paper';

import { CIUDADES_DISPONIBLES } from '../courts/catalog';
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
        <Button testID="torneos-crear" mode="contained" onPress={() => navigation.navigate('TournamentForm', {})} style={styles.botonCrear}>
          Crear torneo
        </Button>
      ) : null}
      <Button mode="text" onPress={() => navigation.navigate('MyTournaments')} style={styles.botonCrear}>
        Mis torneos
      </Button>

      <SegmentedButtons
        value={ciudad ?? 'TODAS'}
        onValueChange={(valor) => setCiudad(valor === 'TODAS' ? undefined : valor)}
        buttons={[{ value: 'TODAS', label: 'Todas' }, ...CIUDADES_DISPONIBLES.map((opcion) => ({ value: opcion.ciudad, label: opcion.ciudad }))]}
        style={styles.filtro}
      />

      {busqueda.isLoading ? (
        <View style={styles.centro} testID="torneos-cargando">
          <ActivityIndicator size="large" />
        </View>
      ) : busqueda.isError ? (
        <View style={styles.centro}>
          <Text variant="bodyMedium" style={styles.mensaje}>
            No se pudo conectar con el servidor.
          </Text>
          <Button mode="contained" onPress={() => busqueda.refetch()}>
            Reintentar
          </Button>
        </View>
      ) : torneos.length === 0 ? (
        <View style={styles.centro} testID="torneos-vacio">
          <Text variant="bodyMedium">No hay torneos disponibles con ese filtro.</Text>
        </View>
      ) : (
        <FlatList
          data={torneos}
          keyExtractor={(torneo) => torneo.id}
          renderItem={({ item }: { item: Tournament }) => (
            <Button testID={`torneo-item-${item.id}`} mode="outlined" onPress={() => navigation.navigate('TournamentDetail', { tournamentId: item.id })} style={styles.item}>
              {`${item.nombre} — ${item.ciudad} — ${ETIQUETA_FORMATO[item.formato] ?? item.formato}`}
            </Button>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <Button testID="torneos-cargar-mas" mode="outlined" onPress={() => busqueda.fetchNextPage()} loading={busqueda.isFetchingNextPage}>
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
  botonCrear: {
    marginBottom: spacing.md,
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
  item: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
