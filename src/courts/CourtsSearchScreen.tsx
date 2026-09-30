import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { UbicacionSelect } from '../locations/components/UbicacionSelect';
import { useMunicipios } from '../locations/hooks/useMunicipios';
import { useUbicacionFiltro } from '../players/hooks/useUbicacionFiltro';
import { spacing } from '../shared/theme/theme';
import { useCourtsSearch } from './hooks/useCourtsSearch';
import type { Court } from './api/types';
import type { CourtsStackParamList } from './CourtsStack';

/** Búsqueda de canchas (jugador) — pantalla mostrada por CourtsHomeScreen cuando el rol no es
 * DUENO_CANCHA (D1 de design.md). La ubicación arranca preseleccionada con la del perfil. */
export function CourtsSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList>>();
  const { ubicacion, setUbicacion, listo } = useUbicacionFiltro();

  const municipiosQuery = useMunicipios(ubicacion.departamentoId);
  const municipioNombre = municipiosQuery.data?.find((m) => m.id === ubicacion.municipioId)?.descripcion ?? '';

  const busqueda = useCourtsSearch(ubicacion.municipioId);
  const canchas = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  if (!listo || busqueda.isLoading) {
    return <LoadingState testID="canchas-cargando" />;
  }

  if (busqueda.isError) {
    return <ErrorState onRetry={() => busqueda.refetch()} />;
  }

  return (
    <View style={styles.container}>
      <UbicacionSelect value={ubicacion} onChange={setUbicacion} />

      {ubicacion.municipioId == null ? (
        <EmptyState
          testID="canchas-sin-municipio"
          message="Seleccioná un departamento y un municipio para buscar canchas."
        />
      ) : canchas.length === 0 ? (
        <EmptyState testID="canchas-vacio" message={`No hay canchas activas en ${municipioNombre} todavía.`} />
      ) : (
        <FlatList
          data={canchas}
          keyExtractor={(cancha) => cancha.id}
          contentContainerStyle={styles.lista}
          renderItem={({ item }: { item: Court }) => (
            <AppCard
              testID={`cancha-item-${item.id}`}
              style={styles.tarjeta}
              onPress={() => navigation.navigate('CourtDetail', { canchaId: item.id })}
            >
              <AppCard.Title title={item.nombre} subtitle={item.direccion} />
            </AppCard>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="canchas-cargar-mas"
                onPress={() => busqueda.fetchNextPage()}
                loading={busqueda.isFetchingNextPage}
                style={styles.cargarMas}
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
  lista: {
    gap: spacing.sm,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  cargarMas: {
    marginTop: spacing.sm,
  },
});
