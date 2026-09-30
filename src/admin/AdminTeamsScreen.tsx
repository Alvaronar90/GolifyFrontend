import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect } from '../shared/components/Select';
import { spacing } from '../shared/theme/theme';
import { useAdminTeamsSearch } from './hooks/useAdminTeamsSearch';
import type { AdminTeamItem, EstadoCuenta } from './api/types';

type CapitanEstadoFiltro = EstadoCuenta | 'TODAS';

function numeroOIndefinido(texto: string): number | undefined {
  const valor = Number(texto);
  return texto.trim().length > 0 && Number.isFinite(valor) ? valor : undefined;
}

function ResultadoItem({ item }: { item: AdminTeamItem }) {
  return (
    <AppCard testID={`admin-equipo-${item.id}`} style={styles.tarjeta}>
      <AppCard.Title
        title={item.nombre}
        subtitle={`${item.estado === 'ACTIVO' ? 'Activo' : 'Disuelto'} — ${item.integrantes} integrante(s)`}
      />
      <Text variant="bodySmall" style={styles.capitan}>
        Capitán: {item.capitanNombre ?? 'Sin perfil'} ({item.capitanEstadoCuenta === 'ACTIVA' ? 'cuenta activa' : 'cuenta desactivada'})
      </Text>
    </AppCard>
  );
}

/** Listado administrativo de equipos (`GET /admin/teams`, rol `ADMIN`) — distinto de la búsqueda
 * pública: incluye disueltos y no filtra por visibilidad (design.md de
 * admin-panel-resumenes-filtros). */
export function AdminTeamsScreen() {
  const [nombre, setNombre] = useState('');
  const [integrantesMinTexto, setIntegrantesMinTexto] = useState('');
  const [integrantesMaxTexto, setIntegrantesMaxTexto] = useState('');
  const [capitanEstado, setCapitanEstado] = useState<CapitanEstadoFiltro>('TODAS');

  const busqueda = useAdminTeamsSearch({
    nombre: nombre.trim() || undefined,
    integrantesMin: numeroOIndefinido(integrantesMinTexto),
    integrantesMax: numeroOIndefinido(integrantesMaxTexto),
    capitanEstado: capitanEstado === 'TODAS' ? undefined : capitanEstado,
  });
  const equipos = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.container}>
      <AppTextField testID="admin-equipos-nombre" label="Buscar por nombre" value={nombre} onChangeText={setNombre} style={styles.campo} />

      <View style={styles.filaIntegrantes}>
        <AppTextField
          testID="admin-equipos-integrantes-min"
          label="Mín. integrantes"
          value={integrantesMinTexto}
          onChangeText={setIntegrantesMinTexto}
          keyboardType="number-pad"
          style={styles.campoIntegrantes}
        />
        <AppTextField
          testID="admin-equipos-integrantes-max"
          label="Máx. integrantes"
          value={integrantesMaxTexto}
          onChangeText={setIntegrantesMaxTexto}
          keyboardType="number-pad"
          style={styles.campoIntegrantes}
        />
      </View>

      <AppSelect<CapitanEstadoFiltro>
        testID="admin-equipos-filtro-capitan"
        label="Estado de la cuenta del capitán"
        value={capitanEstado}
        onValueChange={setCapitanEstado}
        options={[
          { value: 'TODAS', label: 'Todas' },
          { value: 'ACTIVA', label: 'Capitán activo' },
          { value: 'DESACTIVADA', label: 'Capitán desactivado' },
        ]}
        style={styles.filtro}
      />

      {busqueda.isLoading ? (
        <LoadingState testID="admin-equipos-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : equipos.length === 0 ? (
        <EmptyState testID="admin-equipos-vacio" message="No hay equipos con esos filtros." />
      ) : (
        <FlatList
          data={equipos}
          keyExtractor={(equipo) => equipo.id}
          renderItem={({ item }) => <ResultadoItem item={item} />}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID="admin-equipos-cargar-mas"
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
  filaIntegrantes: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  campoIntegrantes: {
    flex: 1,
  },
  filtro: {
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  capitan: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
});
