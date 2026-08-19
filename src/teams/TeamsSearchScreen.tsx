import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, SegmentedButtons, Text } from 'react-native-paper';

import { CIUDADES_DISPONIBLES } from '../courts/catalog';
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
        <Button testID="equipos-crear" mode="contained" onPress={() => navigation.navigate('TeamForm', {})} style={styles.botonCrear}>
          Crear equipo
        </Button>
      ) : null}
      <Button mode="text" onPress={() => navigation.navigate('MyTeams')} style={styles.botonCrear}>
        Mis equipos
      </Button>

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
        <View style={styles.centro} testID="equipos-cargando">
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
      ) : equipos.length === 0 ? (
        <View style={styles.centro} testID="equipos-vacio">
          <Text variant="bodyMedium">No hay equipos disponibles con ese filtro.</Text>
        </View>
      ) : (
        <FlatList
          data={equipos}
          keyExtractor={(equipo) => equipo.id}
          renderItem={({ item }: { item: Team }) => (
            <Button testID={`equipo-item-${item.id}`} mode="outlined" onPress={() => navigation.navigate('TeamDetail', { teamId: item.id })} style={styles.item}>
              {`${item.nombre} — ${item.ciudad}`}
            </Button>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <Button testID="equipos-cargar-mas" mode="outlined" onPress={() => busqueda.fetchNextPage()} loading={busqueda.isFetchingNextPage}>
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
