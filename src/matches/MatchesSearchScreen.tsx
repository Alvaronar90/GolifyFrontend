import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

import { CampoFecha } from '../shared/components/CampoFecha';
import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useMySubscription } from '../subscriptions/hooks/useMySubscription';
import { useMatchesSearch } from './hooks/useMatchesSearch';
import type { Genero, Match, Nivel } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

type NivelFiltro = Nivel | 'TODOS';
type GeneroFiltro = Genero | 'TODOS';

/** "Crear encuentro" se muestra con Premium activo o con rol `DUENO_CANCHA` (contrato de
 * `encuentros-configuracion-avanzada`, mismo patrón que `TournamentsSearchScreen`) — el 403 del
 * backend sigue siendo la verificación real. */
export function MatchesSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const rol = useSessionStore((state) => state.sesion?.rol);
  const [fecha, setFecha] = useState<Date | null>(null);
  const [nivel, setNivel] = useState<NivelFiltro>('TODOS');
  const [genero, setGenero] = useState<GeneroFiltro>('TODOS');

  const suscripcion = useMySubscription();
  const puedeCrear = rol === 'DUENO_CANCHA' || suscripcion.data?.tienePremium;
  const busqueda = useMatchesSearch({
    fecha: fecha ? aFechaIso(fecha) : undefined,
    nivel: nivel === 'TODOS' ? undefined : nivel,
    genero: genero === 'TODOS' ? undefined : genero,
  });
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

      <SegmentedButtons
        value={nivel}
        onValueChange={(valor) => setNivel(valor as NivelFiltro)}
        buttons={[
          { value: 'TODOS', label: 'Todos' },
          { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
          { value: 'RECREATIVO', label: 'Recreativo' },
          { value: 'COMPETITIVO', label: 'Competitivo' },
        ]}
        style={styles.filtro}
      />

      <SegmentedButtons
        value={genero}
        onValueChange={(valor) => setGenero(valor as GeneroFiltro)}
        buttons={[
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

      {busqueda.isLoading ? (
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
