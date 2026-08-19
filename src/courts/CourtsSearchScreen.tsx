import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Card, SegmentedButtons, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { CIUDADES_DISPONIBLES } from './catalog';
import { useCourtsSearch } from './hooks/useCourtsSearch';
import type { Court } from './api/types';
import type { CourtsStackParamList } from './CourtsStack';

/** Búsqueda de canchas (jugador) — pantalla mostrada por CourtsHomeScreen cuando el rol no es
 * DUENO_CANCHA (D1 de design.md). */
export function CourtsSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList>>();
  const [ciudad, setCiudad] = useState(CIUDADES_DISPONIBLES[0].ciudad);

  const busqueda = useCourtsSearch(ciudad);
  const canchas = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  if (busqueda.isLoading) {
    return (
      <View style={styles.centro} testID="canchas-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (busqueda.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => busqueda.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SegmentedButtons
        value={ciudad}
        onValueChange={setCiudad}
        buttons={CIUDADES_DISPONIBLES.map((opcion) => ({ value: opcion.ciudad, label: opcion.ciudad }))}
        style={styles.selector}
      />

      {canchas.length === 0 ? (
        <View style={styles.centro} testID="canchas-vacio">
          <Text variant="bodyMedium">No hay canchas activas en {ciudad} todavía.</Text>
        </View>
      ) : (
        <FlatList
          data={canchas}
          keyExtractor={(cancha) => cancha.id}
          contentContainerStyle={styles.lista}
          renderItem={({ item }: { item: Court }) => (
            <Card
              testID={`cancha-item-${item.id}`}
              style={styles.tarjeta}
              onPress={() => navigation.navigate('CourtDetail', { canchaId: item.id })}
            >
              <Card.Title title={item.nombre} subtitle={item.direccion} />
            </Card>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <Button
                testID="canchas-cargar-mas"
                mode="outlined"
                onPress={() => busqueda.fetchNextPage()}
                loading={busqueda.isFetchingNextPage}
                style={styles.cargarMas}
              >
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
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  selector: {
    marginBottom: spacing.md,
  },
  lista: {
    gap: spacing.sm,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  cargarMas: {
    marginTop: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
