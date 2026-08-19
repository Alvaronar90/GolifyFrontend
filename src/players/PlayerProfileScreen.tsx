import { RouteProp, useRoute } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { usePlayerById } from './hooks/usePlayerById';
import type { ProfileStackParamList } from './ProfileStack';

const ETIQUETA_NIVEL: Record<string, string> = {
  PRINCIPIANTE: 'Principiante',
  INTERMEDIO: 'Intermedio',
  AVANZADO: 'Avanzado',
};

/** Perfil de solo lectura de otro jugador (players) — destino reutilizable desde módulos futuros
 * (equipos, encuentros, invitaciones) una vez tengan listados reales de jugadores. */
export function PlayerProfileScreen() {
  const { params } = useRoute<RouteProp<ProfileStackParamList, 'PlayerProfile'>>();
  const perfilQuery = usePlayerById(params.usuarioId);

  if (perfilQuery.isLoading) {
    return (
      <View style={styles.centro} testID="jugador-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (perfilQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => perfilQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (!perfilQuery.data?.encontrado || !perfilQuery.data.perfil) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Jugador no encontrado.</Text>
      </View>
    );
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
      {perfil.ciudad || perfil.departamento ? (
        <Text variant="bodyMedium">{[perfil.ciudad, perfil.departamento].filter(Boolean).join(', ')}</Text>
      ) : null}
      {perfil.nivelPreferido ? <Text variant="bodyMedium">{ETIQUETA_NIVEL[perfil.nivelPreferido]}</Text> : null}
      <Text variant="bodyMedium">Edad: {perfil.edad} años</Text>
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
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
