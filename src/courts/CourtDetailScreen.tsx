import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useCourt } from './hooks/useCourt';
import type { CourtsStackParamList } from './CourtsStack';

/** Detalle de cancha (jugador) — el dueño navega a su perfil en la capability players, en la tab
 * "Perfil", no en este stack (navegación cruzada entre tabs). */
export function CourtDetailScreen() {
  // Sin genérico: esta pantalla solo navega fuera de CourtsStack (a la tab "Perfil"), no dentro de
  // él — NativeStackNavigationProp<CourtsStackParamList> rechazaría esa navegación cruzada por tipos.
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'CourtDetail'>>();
  const canchaQuery = useCourt(params.canchaId);

  if (canchaQuery.isLoading) {
    return (
      <View style={styles.centro} testID="cancha-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (canchaQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => canchaQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (!canchaQuery.data?.disponible || !canchaQuery.data.cancha) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Esta cancha no está disponible.</Text>
      </View>
    );
  }

  const cancha = canchaQuery.data.cancha;

  function verPerfilDueno() {
    // Navegación cruzada a la tab "Perfil" (capability players) — bubblea al Tab.Navigator padre,
    // que no está en CourtsStackParamList (patrón documentado de React Navigation para navegar a
    // otro stack anidado bajo una tab distinta).
    navigation.navigate('Perfil', { screen: 'PlayerProfile', params: { usuarioId: cancha.duenoUsuarioId } } as never);
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">{cancha.nombre}</Text>
      {cancha.descripcion ? <Text variant="bodyMedium">{cancha.descripcion}</Text> : null}
      <Text variant="bodyMedium">{cancha.direccion}</Text>
      <Text variant="bodyMedium">
        {cancha.ciudad}, {cancha.departamento}
      </Text>

      <View style={styles.dueno} testID="cancha-dueno">
        {cancha.duenoFotoUrl ? (
          <Avatar.Image size={48} source={{ uri: cancha.duenoFotoUrl }} />
        ) : (
          <Avatar.Icon size={48} icon="account" />
        )}
        <Button mode="text" onPress={verPerfilDueno}>
          {cancha.duenoNombre ?? 'Dueño de la cancha'}
        </Button>
      </View>

      {cancha.estado === 'ACTIVA' ? (
        <Button
          testID="cancha-reservar"
          mode="contained"
          onPress={() => navigation.navigate('BookingCreate', { canchaId: cancha.id })}
          style={styles.boton}
        >
          Reservar
        </Button>
      ) : null}
      <Button mode="text" onPress={() => navigation.navigate('MyBookings')} style={styles.boton}>
        Mis reservas
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dueno: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  boton: {
    marginTop: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
