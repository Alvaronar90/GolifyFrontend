import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useCourtsByStatus } from './hooks/useCourtsByStatus';
import { useUpdateCourtStatus } from './hooks/useUpdateCourtStatus';
import type { Court, EstadoCancha } from './api/types';

interface ResultadoItemProps {
  court: Court;
  accion: 'activar' | 'desactivar';
}

function ResultadoItem({ court, accion }: ResultadoItemProps) {
  const cambiarEstado = useUpdateCourtStatus(court.id);
  const proximoEstado: EstadoCancha = accion === 'activar' ? 'ACTIVA' : 'INACTIVA';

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
          {accion === 'activar' ? 'Activar' : 'Desactivar'}
        </AppButton>
      </AppCard.Actions>
    </AppCard>
  );
}

interface SeccionProps {
  testIdPrefix: string;
  titulo: string;
  estado: EstadoCancha;
  accion: 'activar' | 'desactivar';
  textoVacio: string;
}

function SeccionCanchasPorEstado({ testIdPrefix, titulo, estado, accion, textoVacio }: SeccionProps) {
  const [nombre, setNombre] = useState('');
  const busqueda = useCourtsByStatus(estado, nombre);
  const canchas = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.seccion} testID={`${testIdPrefix}-seccion`}>
      <Text variant="titleMedium" style={styles.tituloSeccion}>
        {titulo}
      </Text>
      <AppTextField
        testID={`${testIdPrefix}-nombre`}
        label="Buscar por nombre"
        value={nombre}
        onChangeText={setNombre}
        style={styles.campo}
      />

      {busqueda.isLoading ? (
        <LoadingState testID={`${testIdPrefix}-cargando`} />
      ) : busqueda.isError ? (
        <ErrorState onRetry={() => busqueda.refetch()} />
      ) : canchas.length === 0 ? (
        <EmptyState testID={`${testIdPrefix}-vacio`} message={textoVacio} />
      ) : (
        <FlatList
          data={canchas}
          keyExtractor={(cancha) => cancha.id}
          scrollEnabled={false}
          renderItem={({ item }) => <ResultadoItem court={item} accion={accion} />}
          ListFooterComponent={
            busqueda.hasNextPage ? (
              <AppButton
                variant="outline"
                testID={`${testIdPrefix}-cargar-mas`}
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

/** Panel administrativo de canchas (`GET /courts?estado=`, rol `ADMIN`) — dos secciones separadas
 * (activas/inactivas), cada una con su propio filtro de nombre; el `ADMIN` cambia el estado
 * directamente vía `PATCH /courts/{id}/estado`, sin pasar por la solicitud de activación (decisión
 * 2 de design.md de `cancha-activacion-aprobacion`, contrato de listado de
 * `admin-canchas-por-estado`). */
export function CourtsAdminSearchScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <SeccionCanchasPorEstado
        testIdPrefix="canchas-admin-activas"
        titulo="Canchas activas"
        estado="ACTIVA"
        accion="desactivar"
        textoVacio="No hay canchas activas con ese nombre."
      />
      <SeccionCanchasPorEstado
        testIdPrefix="canchas-admin-inactivas"
        titulo="Canchas inactivas"
        estado="INACTIVA"
        accion="activar"
        textoVacio="No hay canchas inactivas con ese nombre."
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  seccion: {
    marginBottom: spacing.xl,
  },
  tituloSeccion: {
    marginBottom: spacing.sm,
  },
  campo: {
    marginBottom: spacing.sm,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
