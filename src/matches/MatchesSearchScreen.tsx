import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { UbicacionSelect } from '../locations/components/UbicacionSelect';
import { useUbicacionFiltro } from '../players/hooks/useUbicacionFiltro';
import { CampoFecha } from '../shared/components/CampoFecha';
import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect } from '../shared/components/Select';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useMySubscription } from '../subscriptions/hooks/useMySubscription';
import { useMatchesSearch } from './hooks/useMatchesSearch';
import type { Genero, Match, Nivel, RangoEdad } from './api/types';
import { OPCIONES_RANGO_EDAD } from './rangosEdad';
import type { MatchesStackParamList } from './MatchesStack';

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

type NivelFiltro = Nivel | 'TODOS';
type GeneroFiltro = Genero | 'TODOS';
type CategoriaFiltro = RangoEdad | 'TODAS';

const OPCIONES_CATEGORIA = [
  { value: 'TODAS' as const, label: 'Todas' },
  ...OPCIONES_RANGO_EDAD.filter((opcion) => opcion.value !== 'PERSONALIZADO'),
  { value: 'PERSONALIZADO' as const, label: 'Personalizada (rango propio)' },
];

/** "Crear encuentro" se muestra con Premium activo o con rol `DUENO_CANCHA` (contrato de
 * `encuentros-configuracion-avanzada`, mismo patrón que `TournamentsSearchScreen`) — el 403 del
 * backend sigue siendo la verificación real. */
export function MatchesSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const rol = useSessionStore((state) => state.sesion?.rol);
  const [fecha, setFecha] = useState<Date | null>(null);
  const [nivel, setNivel] = useState<NivelFiltro>('TODOS');
  const [genero, setGenero] = useState<GeneroFiltro>('TODOS');
  const [categoria, setCategoria] = useState<CategoriaFiltro>('TODAS');
  const ubicacion = useUbicacionFiltro();

  const suscripcion = useMySubscription();
  const puedeCrear = rol === 'DUENO_CANCHA' || suscripcion.data?.tienePremium;
  const busqueda = useMatchesSearch(
    {
      fecha: fecha ? aFechaIso(fecha) : undefined,
      nivel: nivel === 'TODOS' ? undefined : nivel,
      genero: genero === 'TODOS' ? undefined : genero,
      rangoEdad: categoria === 'TODAS' ? undefined : categoria,
      departamentoId: ubicacion.ubicacion.departamentoId ?? undefined,
      municipioId: ubicacion.ubicacion.municipioId ?? undefined,
    },
    { enabled: ubicacion.listo },
  );
  const encuentros = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      {puedeCrear ? (
        <AppButton
          variant="primary"
          testID="encuentros-crear"
          onPress={() => navigation.navigate('MatchCreate', {})}
          style={styles.botonCrear}
        >
          Crear encuentro
        </AppButton>
      ) : null}

      <UbicacionSelect value={ubicacion.ubicacion} onChange={ubicacion.setUbicacion} permitirTodos />

      <AppSelect<CategoriaFiltro>
        testID="encuentros-filtro-categoria"
        label="Categoría"
        value={categoria}
        onValueChange={setCategoria}
        options={OPCIONES_CATEGORIA}
        style={styles.filtro}
      />

      <AppSelect<NivelFiltro>
        testID="encuentros-filtro-nivel"
        label="Nivel"
        value={nivel}
        onValueChange={setNivel}
        options={[
          { value: 'TODOS', label: 'Todos' },
          { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
          { value: 'RECREATIVO', label: 'Recreativo' },
          { value: 'COMPETITIVO', label: 'Competitivo' },
        ]}
        style={styles.filtro}
      />

      <AppSelect<GeneroFiltro>
        testID="encuentros-filtro-genero"
        label="Género"
        value={genero}
        onValueChange={setGenero}
        options={[
          { value: 'TODOS', label: 'Todos' },
          { value: 'MASCULINO', label: 'Masculino' },
          { value: 'FEMENINO', label: 'Femenino' },
          { value: 'MIXTO', label: 'Mixto' },
        ]}
        style={styles.filtro}
      />

      <View style={styles.filaFecha}>
        <CampoFecha
          testID="encuentros-fecha"
          modo="date"
          valor={fecha}
          onCambiar={setFecha}
          etiquetaVacia="Cualquier fecha"
          minimumDate={new Date()}
        />
        {fecha ? (
          <AppButton variant="ghost" testID="encuentros-limpiar-fecha" onPress={() => setFecha(null)}>
            Quitar filtro
          </AppButton>
        ) : null}
      </View>

      {!ubicacion.listo || busqueda.isLoading ? (
        <LoadingState testID="encuentros-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : encuentros.length === 0 ? (
        <EmptyState testID="encuentros-vacio" message="No hay encuentros disponibles con esos filtros." />
      ) : (
        <FlatList
          data={encuentros}
          keyExtractor={(encuentro) => encuentro.id}
          renderItem={({ item }: { item: Match }) => (
            <AppButton
              variant="outline"
              testID={`encuentro-item-${item.id}`}
              onPress={() => navigation.navigate('MatchDetail', { encuentroId: item.id })}
              style={styles.item}
            >
              {`${item.titulo} — ${item.cuposRestantes}/${item.cupoMaximo} cupos`}
            </AppButton>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="encuentros-cargar-mas"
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
    marginBottom: spacing.sm,
  },
  filaFecha: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  item: {
    marginBottom: spacing.sm,
  },
});
