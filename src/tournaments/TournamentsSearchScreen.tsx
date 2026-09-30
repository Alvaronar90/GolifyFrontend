import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { UbicacionSelect } from '../locations/components/UbicacionSelect';
import { useUbicacionFiltro } from '../players/hooks/useUbicacionFiltro';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect } from '../shared/components/Select';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useMySubscription } from '../subscriptions/hooks/useMySubscription';
import { useTournamentsSearch } from './hooks/useTournamentsSearch';
import type { CategoriaTorneo, Tournament } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

const ETIQUETA_FORMATO: Record<string, string> = {
  ELIMINACION_SIMPLE: 'Eliminación simple',
  TODOS_CONTRA_TODOS: 'Todos contra todos',
};

const CATEGORIAS: { value: CategoriaTorneo | 'TODAS'; label: string }[] = [
  { value: 'TODAS', label: 'Todas' },
  { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
  { value: 'RECREATIVO', label: 'Recreativo' },
  { value: 'COMPETITIVO', label: 'Competitivo' },
];

/** "Crear torneo" se muestra con Premium activo o con rol `DUENO_CANCHA` (contrato de
 * `torneos-listado-creacion`) — el 403 del backend sigue siendo la verificación real. Filtros:
 * `categoria`, `nombre` (búsqueda libre) y ubicación (`UbicacionSelect`, preseleccionada con la del
 * perfil). `GET /tournaments` solo filtra por `ciudad` (texto exacto): elegir solo el departamento
 * no restringe resultados. */
export function TournamentsSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList>>();
  const rol = useSessionStore((state) => state.sesion?.rol);
  const ubicacion = useUbicacionFiltro();
  const [categoria, setCategoria] = useState<CategoriaTorneo | undefined>(undefined);
  const [nombre, setNombre] = useState('');

  const suscripcion = useMySubscription();
  const puedeCrear = rol === 'DUENO_CANCHA' || suscripcion.data?.tienePremium;
  const busqueda = useTournamentsSearch(
    { ciudad: ubicacion.municipioNombre, categoria, nombre: nombre.trim() || undefined },
    { enabled: ubicacion.listo },
  );
  const torneos = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      {puedeCrear ? (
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

      <AppTextField testID="torneos-buscar-nombre" label="Buscar por nombre" value={nombre} onChangeText={setNombre} />

      <UbicacionSelect value={ubicacion.ubicacion} onChange={ubicacion.setUbicacion} permitirTodos />

      <AppSelect
        testID="torneos-filtro-categoria"
        label="Categoría"
        value={categoria ?? 'TODAS'}
        onValueChange={(valor) => setCategoria(valor === 'TODAS' ? undefined : valor)}
        options={CATEGORIAS}
        style={styles.filtro}
      />

      {!ubicacion.listo || busqueda.isLoading ? (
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
