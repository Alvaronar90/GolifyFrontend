import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { CampoFecha } from '../shared/components/CampoFecha';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useAdminMatchesSearch } from './hooks/useAdminMatchesSearch';
import type { AdminMatchItem } from './api/types';

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

function aHoraIso(hora: Date): string {
  return hora.toTimeString().slice(0, 5);
}

const ETIQUETA_ESTADO: Record<AdminMatchItem['estado'], string> = {
  ABIERTO: 'Abierto',
  CANCELADO: 'Cancelado',
  REALIZADO: 'Realizado',
  SUSPENDIDO: 'Suspendido',
};

function ResultadoItem({ item }: { item: AdminMatchItem }) {
  return (
    <AppCard testID={`admin-encuentro-${item.id}`} style={styles.tarjeta}>
      <AppCard.Title
        title={item.titulo}
        subtitle={`${ETIQUETA_ESTADO[item.estado] ?? item.estado} — ${new Date(item.inicio).toLocaleString()}`}
      />
    </AppCard>
  );
}

/** Listado administrativo de encuentros (`GET /admin/matches`, rol `ADMIN`) — cualquier estado, a
 * diferencia de la búsqueda pública (design.md de admin-panel-resumenes-filtros). */
export function AdminMatchesScreen() {
  const [fecha, setFecha] = useState<Date | null>(null);
  const [horaDesde, setHoraDesde] = useState<Date | null>(null);
  const [horaHasta, setHoraHasta] = useState<Date | null>(null);

  const busqueda = useAdminMatchesSearch({
    fecha: fecha ? aFechaIso(fecha) : undefined,
    horaDesde: fecha && horaDesde ? aHoraIso(horaDesde) : undefined,
    horaHasta: fecha && horaHasta ? aHoraIso(horaHasta) : undefined,
  });
  const encuentros = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.filaFecha}>
        <CampoFecha testID="admin-encuentros-fecha" modo="date" valor={fecha} onCambiar={setFecha} etiquetaVacia="Cualquier fecha" />
        {fecha ? (
          <AppButton
            variant="ghost"
            testID="admin-encuentros-limpiar-fecha"
            onPress={() => {
              setFecha(null);
              setHoraDesde(null);
              setHoraHasta(null);
            }}
          >
            Quitar filtro
          </AppButton>
        ) : null}
      </View>

      {fecha ? (
        <View style={styles.filaFecha}>
          <CampoFecha
            testID="admin-encuentros-hora-desde"
            modo="time"
            valor={horaDesde}
            onCambiar={setHoraDesde}
            etiquetaVacia="Desde cualquier hora"
            prefijo="Desde"
          />
          <CampoFecha
            testID="admin-encuentros-hora-hasta"
            modo="time"
            valor={horaHasta}
            onCambiar={setHoraHasta}
            etiquetaVacia="Hasta cualquier hora"
            prefijo="Hasta"
          />
        </View>
      ) : null}

      {busqueda.isLoading ? (
        <LoadingState testID="admin-encuentros-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : encuentros.length === 0 ? (
        <EmptyState testID="admin-encuentros-vacio" message="No hay encuentros con esos filtros." />
      ) : (
        <FlatList
          data={encuentros}
          keyExtractor={(encuentro) => encuentro.id}
          renderItem={({ item }) => <ResultadoItem item={item} />}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="admin-encuentros-cargar-mas"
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
  filaFecha: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
