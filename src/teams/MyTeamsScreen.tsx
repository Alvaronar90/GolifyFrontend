import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useMyTeams } from './hooks/useMyTeams';
import type { MyTeam } from './api/types';
import type { TeamsStackParamList } from './TeamsStack';

export function MyTeamsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TeamsStackParamList>>();
  const misEquipos = useMyTeams();

  if (misEquipos.isLoading) {
    return (
      <View style={styles.centro} testID="mis-equipos-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (misEquipos.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => misEquipos.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const items = misEquipos.data?.items ?? [];

  if (items.length === 0) {
    return (
      <View style={styles.centro} testID="mis-equipos-vacio">
        <Text variant="bodyMedium">Todavía no capitaneás ni integrás ningún equipo.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(equipo) => equipo.equipo.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: MyTeam }) => (
        <Card testID={`mi-equipo-${item.equipo.id}`} style={styles.tarjeta} onPress={() => navigation.navigate('TeamDetail', { teamId: item.equipo.id })}>
          <Card.Title title={item.equipo.nombre} subtitle={item.relacion === 'CAPITAN' ? 'Capitán' : 'Miembro'} />
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  lista: {
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
