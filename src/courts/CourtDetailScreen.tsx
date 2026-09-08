import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import { Avatar, Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { ETIQUETAS_DIA_SEMANA } from './components/HorarioAtencionEditor';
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
    return <LoadingState testID="cancha-cargando" />;
  }

  if (canchaQuery.isError) {
    return <ErrorState onRetry={() => canchaQuery.refetch()} />;
  }

  if (!canchaQuery.data?.disponible || !canchaQuery.data.cancha) {
    return <EmptyState message="Esta cancha no está disponible." />;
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
        {cancha.municipioNombre}, {cancha.departamentoNombre}
      </Text>

      {cancha.horarioAtencion.length > 0 ? (
        <View style={styles.horario} testID="cancha-horario">
          <Text variant="titleSmall">Horario de atención</Text>
          {cancha.horarioAtencion.map((rango) => (
            <Text key={rango.diaSemana} variant="bodySmall">
              {ETIQUETAS_DIA_SEMANA[rango.diaSemana]}: {rango.horaInicio} - {rango.horaFin}
            </Text>
          ))}
        </View>
      ) : null}

      <View style={styles.dueno} testID="cancha-dueno">
        {cancha.duenoFotoUrl ? (
          <Avatar.Image size={48} source={{ uri: cancha.duenoFotoUrl }} />
        ) : (
          <Avatar.Icon size={48} icon="account" />
        )}
        <AppButton variant="ghost" onPress={verPerfilDueno}>
          {cancha.duenoNombre ?? 'Dueño de la cancha'}
        </AppButton>
      </View>

      {cancha.estado === 'ACTIVA' ? (
        <AppButton
          variant="primary"
          testID="cancha-reservar"
          onPress={() => navigation.navigate('BookingCreate', { canchaId: cancha.id })}
          style={styles.boton}
        >
          Reservar
        </AppButton>
      ) : null}
      <AppButton variant="ghost" onPress={() => navigation.navigate('MyBookings')} style={styles.boton}>
        Mis reservas
      </AppButton>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  horario: {
    marginTop: spacing.sm,
  },
  dueno: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
