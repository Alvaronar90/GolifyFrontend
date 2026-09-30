import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect } from '../shared/components/Select';
import { spacing } from '../shared/theme/theme';
import { useAdminTournamentsSearch } from './hooks/useAdminTournamentsSearch';
import type { AdminTournamentItem } from './api/types';
import type { EstadoTorneo } from '../tournaments/api/types';

type EstadoFiltro = EstadoTorneo | 'TODOS';

const ETIQUETA_ESTADO: Record<EstadoTorneo, string> = {
  ABIERTO: 'Abierto',
  EN_CURSO: 'En curso',
  CANCELADO: 'Cancelado',
  SUSPENDIDO: 'Suspendido',
  FINALIZADO: 'Finalizado',
};

function ResultadoItem({ item }: { item: AdminTournamentItem }) {
  return (
    <AppCard testID={`admin-torneo-${item.id}`} style={styles.tarjeta}>
      <AppCard.Title
        title={item.nombre}
        subtitle={`${ETIQUETA_ESTADO[item.estado] ?? item.estado} — Organiza: ${item.organizadorNombre ?? 'Sin perfil'}`}
      />
    </AppCard>
  );
}

/** Listado administrativo de torneos (`GET /admin/tournaments`, rol `ADMIN`) — cualquier estado, a
 * diferencia de la búsqueda pública (design.md de admin-panel-resumenes-filtros). */
export function AdminTournamentsScreen() {
  const [nombre, setNombre] = useState('');
  const [organizador, setOrganizador] = useState('');
  const [estado, setEstado] = useState<EstadoFiltro>('TODOS');

  const busqueda = useAdminTournamentsSearch({
    nombre: nombre.trim() || undefined,
    organizador: organizador.trim() || undefined,
    estado: estado === 'TODOS' ? undefined : estado,
  });
  const torneos = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      <AppTextField testID="admin-torneos-nombre" label="Buscar por nombre" value={nombre} onChangeText={setNombre} style={styles.campo} />
      <AppTextField
        testID="admin-torneos-organizador"
        label="Buscar por organizador"
        value={organizador}
        onChangeText={setOrganizador}
        style={styles.campo}
      />

      <AppSelect<EstadoFiltro>
        testID="admin-torneos-filtro-estado"
        label="Estado"
        value={estado}
        onValueChange={setEstado}
        options={[
          { value: 'TODOS', label: 'Todos' },
          { value: 'ABIERTO', label: 'Abierto' },
          { value: 'EN_CURSO', label: 'En curso' },
          { value: 'CANCELADO', label: 'Cancelado' },
          { value: 'SUSPENDIDO', label: 'Suspendido' },
          { value: 'FINALIZADO', label: 'Finalizado' },
        ]}
        style={styles.filtro}
      />

      {busqueda.isLoading ? (
        <LoadingState testID="admin-torneos-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : torneos.length === 0 ? (
        <EmptyState testID="admin-torneos-vacio" message="No hay torneos con esos filtros." />
      ) : (
        <FlatList
          data={torneos}
          keyExtractor={(torneo) => torneo.id}
          renderItem={({ item }) => <ResultadoItem item={item} />}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="admin-torneos-cargar-mas"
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
  campo: {
    marginBottom: spacing.sm,
  },
  filtro: {
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
