import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { UbicacionSelect, type UbicacionValue } from '../locations/components/UbicacionSelect';
import { useUbicacionFiltro } from '../players/hooks/useUbicacionFiltro';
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
  ubicacion: UbicacionValue;
  ubicacionLista: boolean;
}

function SeccionCanchasPorEstado({
  testIdPrefix,
  titulo,
  estado,
  accion,
  textoVacio,
  ubicacion,
  ubicacionLista,
}: SeccionProps) {
  const [nombre, setNombre] = useState('');
  const [contraida, setContraida] = useState(false);
  const busqueda = useCourtsByStatus(estado, nombre, ubicacion, { enabled: ubicacionLista });
  const canchas = busqueda.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <View style={styles.seccion} testID={`${testIdPrefix}-seccion`}>
      <View style={styles.encabezadoSeccion}>
        <Text variant="titleMedium" style={styles.tituloSeccion}>
          {titulo}
        </Text>
        <IconButton
          testID={`${testIdPrefix}-contraer`}
          icon={contraida ? 'chevron-down' : 'chevron-up'}
          accessibilityLabel={contraida ? `Expandir ${titulo.toLowerCase()}` : `Contraer ${titulo.toLowerCase()}`}
          accessibilityState={{ expanded: !contraida }}
          onPress={() => setContraida((valor) => !valor)}
        />
      </View>

      {contraida ? null : (
        <>
          <AppTextField
            testID={`${testIdPrefix}-nombre`}
            label="Buscar por nombre"
            value={nombre}
            onChangeText={setNombre}
            style={styles.campo}
          />

          {!ubicacionLista || busqueda.isLoading ? (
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
        </>
      )}
    </View>
  );
}

/** Panel administrativo de canchas (`GET /courts?estado=`, rol `ADMIN`) — un filtro principal de
 * ubicación (departamento/municipio, preseleccionado con el perfil) que aplica a las dos secciones
 * separadas (activas/inactivas), cada una contraíble y con su propio filtro de nombre; el `ADMIN` cambia el estado
 * directamente vía `PATCH /courts/{id}/estado`, sin pasar por la solicitud de activación (decisión
 * 2 de design.md de `cancha-activacion-aprobacion`, contrato de listado de
 * `admin-canchas-por-estado`). */
export function CourtsAdminSearchScreen() {
  const { ubicacion, setUbicacion, listo } = useUbicacionFiltro();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.filtroPrincipal} testID="canchas-admin-filtro-ubicacion">
        <Text variant="titleMedium" style={styles.tituloSeccion}>
          Ubicación
        </Text>
        <UbicacionSelect value={ubicacion} onChange={setUbicacion} permitirTodos />
      </View>

      <SeccionCanchasPorEstado
        testIdPrefix="canchas-admin-activas"
        titulo="Canchas activas"
        estado="ACTIVA"
        accion="desactivar"
        textoVacio="No hay canchas activas con esos filtros."
        ubicacion={ubicacion}
        ubicacionLista={listo}
      />
      <SeccionCanchasPorEstado
        testIdPrefix="canchas-admin-inactivas"
        titulo="Canchas inactivas"
        estado="INACTIVA"
        accion="activar"
        textoVacio="No hay canchas inactivas con esos filtros."
        ubicacion={ubicacion}
        ubicacionLista={listo}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  filtroPrincipal: {
    marginBottom: spacing.lg,
  },
  seccion: {
    marginBottom: spacing.xl,
  },
  encabezadoSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
