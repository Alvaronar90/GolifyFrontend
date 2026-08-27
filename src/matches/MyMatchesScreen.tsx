import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { FlatList, StyleSheet } from 'react-native';

import { AppCard } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMyMatches } from './hooks/useMyMatches';
import type { MyMatch } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

export function MyMatchesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const misEncuentros = useMyMatches();

  if (misEncuentros.isLoading) {
    return <LoadingState testID="mis-encuentros-cargando" />;
  }

  if (misEncuentros.isError) {
    return <ErrorState onRetry={() => misEncuentros.refetch()} />;
  }

  const items = misEncuentros.data?.items ?? [];

  if (items.length === 0) {
    return (
      <EmptyState
        testID="mis-encuentros-vacio"
        message="Todavía no organizás ni participás en ningún encuentro."
      />
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(encuentro) => encuentro.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: MyMatch }) => (
        <AppCard
          testID={`mi-encuentro-${item.id}`}
          style={styles.tarjeta}
          onPress={() => navigation.navigate('MatchDetail', { encuentroId: item.id })}
        >
          <AppCard.Title title={item.titulo} subtitle={item.miRol === 'ORGANIZADOR' ? 'Organizador' : 'Participante'} />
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
