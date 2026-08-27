import { RouteProp, useRoute } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Avatar, Text } from 'react-native-paper';

import { useAttendanceRating } from '../attendance/hooks/useAttendanceRating';
import { AppButton } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { usePlayerById } from './hooks/usePlayerById';
import type { ProfileStackParamList } from './ProfileStack';

const ETIQUETA_NIVEL: Record<string, string> = {
  PRINCIPIANTE: 'Principiante',
  INTERMEDIO: 'Intermedio',
  AVANZADO: 'Avanzado',
};

const ETIQUETA_GENERO_BASE: Record<string, string> = {
  MASCULINO: 'Masculino',
  FEMENINO: 'Femenino',
};

function generoDeJuegoTexto(generoBase: string | null, juegaMixto: boolean): string | null {
  const partes = [generoBase ? ETIQUETA_GENERO_BASE[generoBase] : null, juegaMixto ? 'Mixto' : null].filter(
    (parte): parte is string => !!parte,
  );
  return partes.length ? partes.join(' + ') : null;
}

/** Perfil de solo lectura de otro jugador (players) — destino reutilizable desde módulos futuros
 * (equipos, encuentros, invitaciones) una vez tengan listados reales de jugadores. */
export function PlayerProfileScreen() {
  const { params } = useRoute<RouteProp<ProfileStackParamList, 'PlayerProfile'>>();
  const perfilQuery = usePlayerById(params.usuarioId);
  const asistenciaQuery = useAttendanceRating(params.usuarioId);

  if (perfilQuery.isLoading) {
    return <LoadingState testID="jugador-cargando" />;
  }

  if (perfilQuery.isError) {
    return <ErrorState onRetry={() => perfilQuery.refetch()} />;
  }

  if (!perfilQuery.data?.encontrado || !perfilQuery.data.perfil) {
    return <EmptyState message="Jugador no encontrado." />;
  }

  const perfil = perfilQuery.data.perfil;

  return (
    <View style={styles.container}>
      {perfil.fotoUrl ? (
        <Avatar.Image size={96} source={{ uri: perfil.fotoUrl }} />
      ) : (
        <Avatar.Icon size={96} icon="account" />
      )}
      <Text variant="headlineSmall" style={styles.nombre}>
        {perfil.nombre ?? 'Jugador sin perfil completado'}
      </Text>
      {perfil.municipioNombre || perfil.departamentoNombre ? (
        <Text variant="bodyMedium">{[perfil.municipioNombre, perfil.departamentoNombre].filter(Boolean).join(', ')}</Text>
      ) : null}
      {generoDeJuegoTexto(perfil.generoBase, perfil.juegaMixto) ? (
        <Text variant="bodyMedium">{generoDeJuegoTexto(perfil.generoBase, perfil.juegaMixto)}</Text>
      ) : null}
      {perfil.nivelPreferido ? <Text variant="bodyMedium">{ETIQUETA_NIVEL[perfil.nivelPreferido]}</Text> : null}
      <Text variant="bodyMedium">Edad: {perfil.edad} años</Text>

      <View style={styles.seccionAsistencia}>
        <Text variant="titleMedium">Asistencia</Text>
        {asistenciaQuery.isLoading ? (
          <ActivityIndicator size="small" testID="asistencia-jugador-cargando" />
        ) : asistenciaQuery.isError ? (
          <View style={styles.centro}>
            <Text variant="bodySmall" testID="asistencia-jugador-error">
              No se pudo cargar la asistencia.
            </Text>
            <AppButton variant="ghost" onPress={() => asistenciaQuery.refetch()}>
              Reintentar
            </AppButton>
          </View>
        ) : asistenciaQuery.data ? (
          <View testID="asistencia-jugador">
            <Text variant="bodyMedium" testID="asistencia-jugador-porcentaje">
              {asistenciaQuery.data.porcentajeAsistencia}% de asistencia
            </Text>
            <Text variant="bodySmall">
              {asistenciaQuery.data.totalAsistencias} asistencias · {asistenciaQuery.data.totalDiscrepancias} discrepancias · {asistenciaQuery.data.totalConvocatorias} convocatorias
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.xs,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  nombre: {
    marginTop: spacing.sm,
  },
  seccionAsistencia: {
    marginTop: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
});
