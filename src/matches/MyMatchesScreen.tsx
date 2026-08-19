import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useMyMatches } from './hooks/useMyMatches';
import type { MyMatch } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

export function MyMatchesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const misEncuentros = useMyMatches();

  if (misEncuentros.isLoading) {
    return (
      <View style={styles.centro} testID="mis-encuentros-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (misEncuentros.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => misEncuentros.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const items = misEncuentros.data?.items ?? [];

  if (items.length === 0) {
    return (
      <View style={styles.centro} testID="mis-encuentros-vacio">
        <Text variant="bodyMedium">Todavía no organizás ni participás en ningún encuentro.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(encuentro) => encuentro.id}
      contentContainerStyle={styles.lista}
      renderItem={({ item }: { item: MyMatch }) => (
        <Card testID={`mi-encuentro-${item.id}`} style={styles.tarjeta} onPress={() => navigation.navigate('MatchDetail', { encuentroId: item.id })}>
          <Card.Title title={item.titulo} subtitle={item.miRol === 'ORGANIZADOR' ? 'Organizador' : 'Participante'} />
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
