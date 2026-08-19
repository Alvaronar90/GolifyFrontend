import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, SegmentedButtons, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useMatchesSearch } from './hooks/useMatchesSearch';
import type { Match, Nivel } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

type NivelFiltro = Nivel | 'TODOS';

export function MatchesSearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const [fecha, setFecha] = useState<Date | null>(null);
  const [nivel, setNivel] = useState<NivelFiltro>('TODOS');
  const [mostrarSelectorFecha, setMostrarSelectorFecha] = useState(false);

  const busqueda = useMatchesSearch({
    fecha: fecha ? aFechaIso(fecha) : undefined,
    nivel: nivel === 'TODOS' ? undefined : nivel,
  });
  const encuentros = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      <Button testID="encuentros-crear" mode="contained" onPress={() => navigation.navigate('MatchCreate', {})} style={styles.botonCrear}>
        Crear encuentro
      </Button>

      <SegmentedButtons
        value={nivel}
        onValueChange={(valor) => setNivel(valor as NivelFiltro)}
        buttons={[
          { value: 'TODOS', label: 'Todos' },
          { value: 'PRINCIPIANTE', label: 'Principiante' },
          { value: 'INTERMEDIO', label: 'Intermedio' },
          { value: 'AVANZADO', label: 'Avanzado' },
        ]}
        style={styles.filtro}
      />

      <View style={styles.filaFecha}>
        <Button testID="encuentros-fecha" mode="outlined" onPress={() => setMostrarSelectorFecha(true)}>
          {fecha ? fecha.toLocaleDateString() : 'Cualquier fecha'}
        </Button>
        {fecha ? (
          <Button testID="encuentros-limpiar-fecha" onPress={() => setFecha(null)}>
            Quitar filtro
          </Button>
        ) : null}
      </View>
      {mostrarSelectorFecha ? (
        <DateTimePicker
          value={fecha ?? new Date()}
          mode="date"
          minimumDate={new Date()}
          onChange={(_evento, seleccion) => {
            setMostrarSelectorFecha(false);
            if (seleccion) {
              setFecha(seleccion);
            }
          }}
        />
      ) : null}

      {busqueda.isLoading ? (
        <View style={styles.centro} testID="encuentros-cargando">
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
      ) : encuentros.length === 0 ? (
        <View style={styles.centro} testID="encuentros-vacio">
          <Text variant="bodyMedium">No hay encuentros disponibles con esos filtros.</Text>
        </View>
      ) : (
        <FlatList
          data={encuentros}
          keyExtractor={(encuentro) => encuentro.id}
          renderItem={({ item }: { item: Match }) => (
            <Button
              testID={`encuentro-item-${item.id}`}
              mode="outlined"
              onPress={() => navigation.navigate('MatchDetail', { encuentroId: item.id })}
              style={styles.item}
            >
              {`${item.titulo} — ${item.cuposRestantes}/${item.cupoMaximo} cupos`}
            </Button>
          )}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <Button
                testID="encuentros-cargar-mas"
                mode="outlined"
                onPress={() => busqueda.fetchNextPage()}
                loading={busqueda.isFetchingNextPage}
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
