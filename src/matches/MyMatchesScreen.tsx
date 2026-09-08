import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { CampoFecha } from '../shared/components/CampoFecha';
import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMyMatches } from './hooks/useMyMatches';
import type { MyMatch } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

const ETIQUETA_NIVEL: Record<string, string> = {
  ENTRENAMIENTO: 'Entrenamiento',
  RECREATIVO: 'Recreativo',
  COMPETITIVO: 'Competitivo',
};

const ETIQUETA_ESTADO: Record<string, string> = {
  ABIERTO: 'Abierto',
  CANCELADO: 'Cancelado',
  REALIZADO: 'Realizado',
  SUSPENDIDO: 'Suspendido',
};

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

/** Filtro por fecha aplicado en cliente (design.md Decision #2): `GET /matches/mine` no pagina ni
 * filtra, así que se filtra sobre la lista ya obtenida. */
export function MyMatchesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const misEncuentros = useMyMatches();
  const [fecha, setFecha] = useState<Date | null>(null);

  if (misEncuentros.isLoading) {
    return <LoadingState testID="mis-encuentros-cargando" />;
  }

  if (misEncuentros.isError) {
    return <ErrorState onRetry={() => misEncuentros.refetch()} />;
  }

  const todosLosItems = misEncuentros.data?.items ?? [];
  const filtroFechaIso = fecha ? aFechaIso(fecha) : null;
  const items = filtroFechaIso ? todosLosItems.filter((encuentro) => encuentro.inicio.startsWith(filtroFechaIso)) : todosLosItems;

  return (
    <View style={styles.container}>
      <View style={styles.filaFecha}>
        <CampoFecha testID="mis-encuentros-fecha" modo="date" valor={fecha} onCambiar={setFecha} etiquetaVacia="Cualquier fecha" />
        {fecha ? (
          <AppButton variant="ghost" testID="mis-encuentros-limpiar-fecha" onPress={() => setFecha(null)}>
            Quitar filtro
          </AppButton>
        ) : null}
      </View>

      {items.length === 0 ? (
        <EmptyState
          testID="mis-encuentros-vacio"
          message={
            todosLosItems.length === 0
              ? 'Todavía no organizás ni participás en ningún encuentro.'
              : 'No hay encuentros que coincidan con esa fecha.'
          }
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(encuentro) => encuentro.id}
          contentContainerStyle={styles.lista}
          renderItem={({ item }: { item: MyMatch }) => (
            <AppCard
              testID={`mi-encuentro-${item.id}`}
              style={styles.tarjeta}
              onPress={() => navigation.navigate('MatchDetail', { encuentroId: item.id })}
            >
              <AppCard.Title
                title={item.titulo}
                subtitle={`${item.miRol === 'ORGANIZADOR' ? 'Organizador' : 'Participante'} — ${ETIQUETA_NIVEL[item.nivel] ?? item.nivel} — ${ETIQUETA_ESTADO[item.estado] ?? item.estado}`}
              />
            </AppCard>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filaFecha: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    paddingBottom: 0,
  },
  lista: {
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
