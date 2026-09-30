import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Chip, HelperText, List, Text, TextInput } from 'react-native-paper';

import { AppTextField } from '../../shared/components/Input';
import { spacing } from '../../shared/theme/theme';
import type { JugadorResumen } from '../api/playersApi';
import { usePlayerSearch } from '../hooks/usePlayerSearch';

export interface BuscadorJugadoresProps {
  seleccionados: JugadorResumen[];
  onCambiar: (seleccionados: JugadorResumen[]) => void;
  /** Prefijo de testIDs: campo \`<testID>\`, resultado \`<testID>-resultado-<id>\`, elegido \`<testID>-seleccionado-<id>\`. */
  testID: string;
  /** Jugadores que no se ofrecen (ej. ya participan o ya tienen invitación). */
  excluidos?: string[];
}

/**
 * Buscador de jugadores por nombre (\`GET /players/search\`) con selección múltiple: los elegidos se
 * muestran como chips removibles sobre el campo. Reemplaza el ingreso manual del id del jugador.
 */
export function BuscadorJugadores({ seleccionados, onCambiar, testID, excluidos = [] }: BuscadorJugadoresProps) {
  const [texto, setTexto] = useState('');
  const busqueda = usePlayerSearch(texto);
  const idsElegidos = new Set(seleccionados.map((jugador) => jugador.usuarioId));
  const resultados = (busqueda.data ?? []).filter(
    (jugador) => !idsElegidos.has(jugador.usuarioId) && !excluidos.includes(jugador.usuarioId),
  );
  const buscando = texto.trim().length >= 2;

  function elegir(jugador: JugadorResumen) {
    onCambiar([...seleccionados, jugador]);
    setTexto('');
  }

  function quitar(usuarioId: string) {
    onCambiar(seleccionados.filter((jugador) => jugador.usuarioId !== usuarioId));
  }

  return (
    <View>
      {seleccionados.length > 0 ? (
        <View style={styles.chips}>
          {seleccionados.map((jugador) => (
            <Chip
              key={jugador.usuarioId}
              testID={`${testID}-seleccionado-${jugador.usuarioId}`}
              avatar={
                jugador.fotoUrl ? (
                  <Avatar.Image size={24} source={{ uri: jugador.fotoUrl }} />
                ) : (
                  <Avatar.Icon size={24} icon="account" />
                )
              }
              onClose={() => quitar(jugador.usuarioId)}
              closeIcon="close"
              style={styles.chip}
            >
              {jugador.nombre ?? 'Jugador sin nombre'}
            </Chip>
          ))}
        </View>
      ) : null}

      <AppTextField
        testID={testID}
        label="Buscar jugador por nombre"
        value={texto}
        onChangeText={setTexto}
        autoCapitalize="words"
        left={<TextInput.Icon icon="magnify" />}
      />

      {!buscando ? (
        <HelperText type="info" visible>
          Escribí al menos 2 letras del nombre.
        </HelperText>
      ) : busqueda.isError ? (
        <HelperText type="error" visible testID={`${testID}-error`}>
          No se pudo buscar jugadores. Revisá tu conexión e intentá de nuevo.
        </HelperText>
      ) : busqueda.isSuccess && resultados.length === 0 ? (
        <Text variant="bodySmall" style={styles.vacio} testID={`${testID}-vacio`}>
          No se encontraron jugadores con ese nombre.
        </Text>
      ) : (
        resultados.map((jugador) => (
          <List.Item
            key={jugador.usuarioId}
            testID={`${testID}-resultado-${jugador.usuarioId}`}
            title={jugador.nombre ?? 'Jugador sin nombre'}
            left={(props) =>
              jugador.fotoUrl ? (
                <Avatar.Image {...props} size={32} source={{ uri: jugador.fotoUrl }} />
              ) : (
                <Avatar.Icon {...props} size={32} icon="account" />
              )
            }
            right={(props) => <List.Icon {...props} icon="plus-circle-outline" />}
            onPress={() => elegir(jugador)}
            accessibilityLabel={`Agregar a ${jugador.nombre ?? 'jugador sin nombre'}`}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  chip: {
    marginBottom: spacing.xs,
  },
  vacio: {
    marginVertical: spacing.sm,
  },
});
