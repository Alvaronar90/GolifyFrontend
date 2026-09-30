import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, Menu, TextInput } from 'react-native-paper';

import { spacing } from '../../shared/theme/theme';
import { useDepartamentos } from '../hooks/useDepartamentos';
import { useMunicipios } from '../hooks/useMunicipios';

export interface UbicacionValue {
  departamentoId: number | null;
  municipioId: number | null;
}

export interface UbicacionSelectProps {
  value: UbicacionValue;
  onChange: (value: UbicacionValue) => void;
  /** Para filtros de búsqueda: agrega la opción "Todos" al principio de cada menú, que deja el
   * campo en `null` (sin filtrar por ese nivel). Los formularios no la usan: ahí la ubicación es
   * obligatoria o se deja vacía. */
  permitirTodos?: boolean;
}

const ETIQUETA_TODOS = 'Todos';

/**
 * Selects encadenados departamento → municipio (design.md D2/spec locations: `Menu` de Paper
 * anclado a un `TextInput` de solo lectura, no un `Dialog`). Cambiar el departamento limpia
 * `municipioId` en el mismo `onChange` — el consumidor (RegistroScreen, MyProfileScreen) nunca
 * necesita reconciliar esa invariante por su cuenta. El ícono de cada campo es el disparador
 * táctil del `Menu` — el `TextInput` en sí solo muestra el valor (`editable={false}`).
 */
export function UbicacionSelect({ value, onChange, permitirTodos = false }: UbicacionSelectProps) {
  const [menuDepartamentoAbierto, setMenuDepartamentoAbierto] = useState(false);
  const [menuMunicipioAbierto, setMenuMunicipioAbierto] = useState(false);

  const departamentosQuery = useDepartamentos();
  const municipiosQuery = useMunicipios(value.departamentoId);

  const departamentoSeleccionado = departamentosQuery.data?.find((d) => d.id === value.departamentoId);
  const municipioSeleccionado = municipiosQuery.data?.find((m) => m.id === value.municipioId);
  const municipioHabilitado = value.departamentoId != null;

  function seleccionarDepartamento(departamentoId: number | null) {
    setMenuDepartamentoAbierto(false);
    onChange({ departamentoId, municipioId: null });
  }

  function seleccionarMunicipio(municipioId: number | null) {
    setMenuMunicipioAbierto(false);
    onChange({ ...value, municipioId });
  }

  return (
    <View style={styles.contenedor}>
      <Menu
        visible={menuDepartamentoAbierto}
        onDismiss={() => setMenuDepartamentoAbierto(false)}
        anchor={
          <TextInput
            testID="ubicacion-departamento"
            label="Departamento"
            value={departamentoSeleccionado?.descripcion ?? (permitirTodos ? ETIQUETA_TODOS : '')}
            editable={false}
            right={
              <TextInput.Icon
                testID="ubicacion-departamento-icono"
                icon="menu-down"
                onPress={() => setMenuDepartamentoAbierto(true)}
              />
            }
          />
        }
      >
        {departamentosQuery.isLoading ? (
          <Menu.Item disabled title="Cargando..." />
        ) : departamentosQuery.isError ? (
          <Menu.Item
            testID="ubicacion-departamento-reintentar"
            title="Reintentar"
            onPress={() => departamentosQuery.refetch()}
          />
        ) : (
          <>
            {permitirTodos ? (
              <Menu.Item
                testID="ubicacion-departamento-todos"
                title={ETIQUETA_TODOS}
                onPress={() => seleccionarDepartamento(null)}
              />
            ) : null}
            {departamentosQuery.data?.map((departamento) => (
              <Menu.Item
                key={departamento.id}
                title={departamento.descripcion}
                onPress={() => seleccionarDepartamento(departamento.id)}
              />
            ))}
          </>
        )}
      </Menu>
      {departamentosQuery.isError ? (
        <HelperText type="error" visible testID="ubicacion-departamento-error">
          No se pudo cargar el catálogo de departamentos.
        </HelperText>
      ) : null}

      <Menu
        visible={menuMunicipioAbierto}
        onDismiss={() => setMenuMunicipioAbierto(false)}
        anchor={
          <TextInput
            testID="ubicacion-municipio"
            label="Municipio"
            value={municipioSeleccionado?.descripcion ?? (permitirTodos && municipioHabilitado ? ETIQUETA_TODOS : '')}
            editable={false}
            disabled={!municipioHabilitado}
            right={
              <TextInput.Icon
                testID="ubicacion-municipio-icono"
                icon="menu-down"
                onPress={() => municipioHabilitado && setMenuMunicipioAbierto(true)}
              />
            }
          />
        }
      >
        {municipiosQuery.isLoading ? (
          <Menu.Item disabled title="Cargando..." />
        ) : municipiosQuery.isError ? (
          <Menu.Item
            testID="ubicacion-municipio-reintentar"
            title="Reintentar"
            onPress={() => municipiosQuery.refetch()}
          />
        ) : (
          <>
            {permitirTodos ? (
              <Menu.Item
                testID="ubicacion-municipio-todos"
                title={ETIQUETA_TODOS}
                onPress={() => seleccionarMunicipio(null)}
              />
            ) : null}
            {municipiosQuery.data?.map((municipio) => (
              <Menu.Item
                key={municipio.id}
                title={municipio.descripcion}
                onPress={() => seleccionarMunicipio(municipio.id)}
              />
            ))}
          </>
        )}
      </Menu>
      {municipiosQuery.isError ? (
        <HelperText type="error" visible testID="ubicacion-municipio-error">
          No se pudo cargar los municipios de ese departamento.
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    marginBottom: spacing.xs,
  },
});
