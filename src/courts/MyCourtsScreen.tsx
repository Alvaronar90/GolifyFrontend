import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useMyCourts } from './hooks/useMyCourts';
import { useUpdateCourtStatus } from './hooks/useUpdateCourtStatus';
import type { Court } from './api/types';
import type { CourtsStackParamList } from './CourtsStack';

interface CourtListItemProps {
  court: Court;
  onEditar: () => void;
  onMediosDePago: () => void;
  onComprobantes: () => void;
}

function CourtListItem({ court, onEditar, onMediosDePago, onComprobantes }: CourtListItemProps) {
  const cambiarEstado = useUpdateCourtStatus(court.id);
  const proximoEstado = court.estado === 'ACTIVA' ? 'INACTIVA' : 'ACTIVA';

  return (
    <Card testID={`cancha-mia-${court.id}`} style={styles.tarjeta}>
      <Card.Title title={court.nombre} subtitle={court.estado === 'ACTIVA' ? 'Activa' : 'Inactiva'} />
      <Card.Actions>
        <Button testID={`cancha-mia-editar-${court.id}`} onPress={onEditar}>
          Editar
        </Button>
        <Button
          testID={`cancha-mia-toggle-${court.id}`}
          onPress={() => cambiarEstado.mutate(proximoEstado)}
          loading={cambiarEstado.isPending}
          disabled={cambiarEstado.isPending}
        >
          {court.estado === 'ACTIVA' ? 'Desactivar' : 'Activar'}
        </Button>
        <Button testID={`cancha-mia-medios-${court.id}`} onPress={onMediosDePago}>
          Medios de pago
        </Button>
        <Button testID={`cancha-mia-comprobantes-${court.id}`} onPress={onComprobantes}>
          Comprobantes
        </Button>
      </Card.Actions>
    </Card>
  );
}

/** Panel del dueño — pantalla mostrada por CourtsHomeScreen cuando el rol es DUENO_CANCHA. */
export function MyCourtsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList>>();
  const misCanchas = useMyCourts();

  if (misCanchas.isLoading) {
    return (
      <View style={styles.centro} testID="mis-canchas-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (misCanchas.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => misCanchas.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const canchas = misCanchas.data?.items ?? [];

  if (canchas.length === 0) {
    return (
      <View style={styles.centro} testID="mis-canchas-vacio">
        <Text variant="bodyMedium" style={styles.mensaje}>
          Todavía no registraste ninguna cancha.
        </Text>
        <Button mode="contained" onPress={() => navigation.navigate('CourtForm', {})}>
          Registrar cancha
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button
        testID="mis-canchas-registrar"
        mode="contained"
        onPress={() => navigation.navigate('CourtForm', {})}
        style={styles.botonRegistrar}
      >
        Registrar cancha
      </Button>
      <FlatList
        data={canchas}
        keyExtractor={(cancha) => cancha.id}
        renderItem={({ item }) => (
          <CourtListItem
            court={item}
            onEditar={() => navigation.navigate('CourtForm', { canchaId: item.id })}
            onMediosDePago={() => navigation.navigate('PaymentMethods', { canchaId: item.id })}
            onComprobantes={() => navigation.navigate('PaymentProofs', { canchaId: item.id })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  botonRegistrar: {
    marginBottom: spacing.md,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
