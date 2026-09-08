import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useCourtsAdminSearch } from './hooks/useCourtsAdminSearch';
import { useUpdateCourtStatus } from './hooks/useUpdateCourtStatus';
import type { Court } from './api/types';

interface ResultadoItemProps {
  court: Court;
}

function ResultadoItem({ court }: ResultadoItemProps) {
  const cambiarEstado = useUpdateCourtStatus(court.id);
  const proximoEstado = court.estado === 'ACTIVA' ? 'INACTIVA' : 'ACTIVA';

  return (
    <AppCard testID={`cancha-admin-${court.id}`} style={styles.tarjeta}>
      <AppCard.Title title={court.nombre} subtitle={court.estado === 'ACTIVA' ? 'Activa' : 'Inactiva'} />
      <AppCard.Actions>
        <AppButton
          variant="ghost"
          testID={`cancha-admin-toggle-${court.id}`}
          onPress={() => cambiarEstado.mutate(proximoEstado)}
          loading={cambiarEstado.isPending}
          disabled={cambiarEstado.isPending}
        >
          {court.estado === 'ACTIVA' ? 'Desactivar' : 'Activar'}
        </AppButton>
      </AppCard.Actions>
    </AppCard>
  );
}

/** Búsqueda administrativa de canchas por nombre (`GET /courts?nombre=`, rol `ADMIN`) — el `ADMIN`
 * cambia el estado directamente vía `PATCH /courts/{id}/estado`, sin pasar por la solicitud de
 * activación (decisión 2 de design.md de `cancha-activacion-aprobacion`). */
export function CourtsAdminSearchScreen() {
  const [nombre, setNombre] = useState('');
  const busqueda = useCourtsAdminSearch(nombre);
  const canchas = busqueda.data?.items ?? [];

  return (
    <View style={styles.container}>
      <AppTextField testID="canchas-admin-nombre" label="Buscar por nombre" value={nombre} onChangeText={setNombre} />

      {busqueda.isLoading ? (
        <LoadingState testID="canchas-admin-cargando" />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : nombre.trim().length === 0 ? (
        <EmptyState testID="canchas-admin-sin-busqueda" message="Escribí un nombre para buscar canchas." />
      ) : canchas.length === 0 ? (
        <EmptyState testID="canchas-admin-vacio" message="No se encontraron canchas con ese nombre." />
      ) : (
        <FlatList data={canchas} keyExtractor={(cancha) => cancha.id} renderItem={({ item }) => <ResultadoItem court={item} />} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
