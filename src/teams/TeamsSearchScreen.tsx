import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Avatar } from 'react-native-paper';

import { UbicacionSelect } from '../locations/components/UbicacionSelect';
import { useUbicacionFiltro } from '../players/hooks/useUbicacionFiltro';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect } from '../shared/components/Select';
import { spacing } from '../shared/theme/theme';
import { useMySubscription } from '../subscriptions/hooks/useMySubscription';
import { useTeamsSearch } from './hooks/useTeamsSearch';
import type { CategoriaEquipo, Team } from './api/types';
import type { TeamsStackParamList } from './TeamsStack';

const CATEGORIAS: { value: CategoriaEquipo | 'TODAS'; label: string }[] = [
  { value: 'TODAS', label: 'Todas' },
  { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
  { value: 'RECREATIVO', label: 'Recreativo' },
  { value: 'COMPETITIVO', label: 'Competitivo' },
];

/** D1 de design.md: "Crear equipo" solo se muestra con Premium activo — el 403 del backend sigue
 * siendo la verificación real. Filtros: `categoria`, `nombre` (búsqueda libre) y ubicación
 * (`UbicacionSelect` departamento → municipio, preseleccionada con la del perfil); el backend filtra
 * `ciudad`/`departamento` por texto exacto, así que se envían los nombres del catálogo. */
export function TeamsSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TeamsStackParamList>>();
  const ubicacion = useUbicacionFiltro();
  const [categoria, setCategoria] = useState<CategoriaEquipo | undefined>(undefined);
  const [nombre, setNombre] = useState('');

  const suscripcion = useMySubscription();
  const busqueda = useTeamsSearch(
    {
      departamento: ubicacion.departamentoNombre,
      ciudad: ubicacion.municipioNombre,
      categoria,
      nombre: nombre.trim() || undefined,
    },
    { enabled: ubicacion.listo },
  );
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

      <AppTextField testID="equipos-buscar-nombre" label="Buscar por nombre" value={nombre} onChangeText={setNombre} />

      <UbicacionSelect value={ubicacion.ubicacion} onChange={ubicacion.setUbicacion} permitirTodos />

      <AppSelect
        testID="equipos-filtro-categoria"
        label="Categoría"
        value={categoria ?? 'TODAS'}
        onValueChange={(valor) => setCategoria(valor === 'TODAS' ? undefined : valor)}
        options={CATEGORIAS}
        style={styles.filtro}
      />

      {!ubicacion.listo || busqueda.isLoading ? (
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
              icon={() =>
                item.escudoUrl ? (
                  <Avatar.Image size={24} source={{ uri: item.escudoUrl }} />
                ) : (
                  <Avatar.Icon size={24} icon="shield-outline" />
                )
              }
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
