import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { FlatList, StyleSheet } from 'react-native';
import { Avatar } from 'react-native-paper';

import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMyTeams } from './hooks/useMyTeams';
import type { MyTeam } from './api/types';
import type { TeamsStackParamList } from './TeamsStack';

export function MyTeamsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TeamsStackParamList>>();
  const misEquipos = useMyTeams();

  if (misEquipos.isLoading) {
    return <LoadingState testID="mis-equipos-cargando" />;
  }

  if (misEquipos.isError) {
    return <ErrorState onRetry={() => misEquipos.refetch()} />;
  }

  const items = misEquipos.data?.items ?? [];

  if (items.length === 0) {
    return (
      <EmptyState testID="mis-equipos-vacio" message="Todavía no capitaneás ni integrás ningún equipo." />
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(equipo) => equipo.equipo.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: MyTeam }) => (
        <AppCard
          testID={`mi-equipo-${item.equipo.id}`}
          style={styles.tarjeta}
          onPress={() => navigation.navigate('TeamDetail', { teamId: item.equipo.id })}
        >
          <AppCard.Title
            title={item.equipo.nombre}
            subtitle={item.relacion === 'CAPITAN' ? 'Capitán' : 'Miembro'}
            left={(props) =>
              item.equipo.escudoUrl ? (
                <Avatar.Image {...props} source={{ uri: item.equipo.escudoUrl }} />
              ) : (
                <Avatar.Icon {...props} icon="shield-outline" />
              )
            }
          />
        </AppCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
});
