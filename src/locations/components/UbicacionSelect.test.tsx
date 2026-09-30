import { fireEvent, waitFor } from '@testing-library/react-native';
import { useState } from 'react';

import { renderWithProviders } from '../../shared/testUtils/renderWithProviders';
import * as locationsApi from '../api/locationsApi';
import { UbicacionSelect, type UbicacionValue } from './UbicacionSelect';

jest.mock('../api/locationsApi');

const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;

const DEPARTAMENTOS = [
  { id: 1, codigo: '52', descripcion: 'Nariño' },
  { id: 2, codigo: '11', descripcion: 'Bogotá D.C.' },
];

const MUNICIPIOS_NARINO = [
  { id: 10, codigo: '52001', descripcion: 'Pasto' },
  { id: 11, codigo: '52002', descripcion: 'Albán' },
];

function ControladorDePrueba({
  inicial = { departamentoId: null, municipioId: null },
  permitirTodos = false,
}: {
  inicial?: UbicacionValue;
  permitirTodos?: boolean;
}) {
  const [value, setValue] = useState<UbicacionValue>(inicial);
  return <UbicacionSelect value={value} onChange={setValue} permitirTodos={permitirTodos} />;
}

describe('UbicacionSelect', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockResolvedValue(MUNICIPIOS_NARINO);
  });

  it('el select de municipio está deshabilitado sin departamento seleccionado', async () => {
    const { getByTestId, queryByText } = await renderWithProviders(<ControladorDePrueba />);

    await waitFor(() => expect(getByTestId('ubicacion-departamento')).toBeTruthy());
    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));

    expect(obtenerMunicipiosMock).not.toHaveBeenCalled();
    expect(queryByText('Pasto')).toBeNull();
  });

  it('seleccionar un departamento carga y habilita el select de municipio', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    await fireEvent.press(getByText('Nariño'));

    await waitFor(() => expect(obtenerMunicipiosMock).toHaveBeenCalledWith(1));

    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
  });

  it('cambiar de departamento limpia el municipio ya seleccionado', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    await fireEvent.press(getByText('Nariño'));

    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
    await fireEvent.press(getByText('Pasto'));

    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));

    obtenerMunicipiosMock.mockResolvedValue([{ id: 20, codigo: '11001', descripcion: 'Bogotá' }]);
    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Bogotá D.C.')).toBeTruthy());
    await fireEvent.press(getByText('Bogotá D.C.'));

    await waitFor(() => {
      expect(getByTestId('ubicacion-municipio').props.value).toBe('');
      expect(obtenerMunicipiosMock).toHaveBeenCalledWith(2);
    });
  });

  it('error de red al cargar departamentos muestra mensaje con reintento', async () => {
    obtenerDepartamentosMock.mockRejectedValue(new Error('network down'));

    const { getByTestId } = await renderWithProviders(<ControladorDePrueba />);

    await waitFor(() => {
      expect(getByTestId('ubicacion-departamento-error')).toBeTruthy();
    });
  });

  it('error de red al cargar municipios muestra mensaje sin descartar el departamento elegido', async () => {
    obtenerMunicipiosMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    await fireEvent.press(getByText('Nariño'));

    await waitFor(() => {
      expect(getByTestId('ubicacion-municipio-error')).toBeTruthy();
    });
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');
  });

  it('sin permitirTodos no ofrece la opción "Todos"', async () => {
    const { getByTestId, getByText, queryByTestId } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    expect(queryByTestId('ubicacion-departamento-todos')).toBeNull();
    expect(getByTestId('ubicacion-departamento').props.value).toBe('');
  });

  it('con permitirTodos muestra "Todos" sin selección y elegirlo limpia departamento y municipio', async () => {
    const { getByTestId } = await renderWithProviders(
      <ControladorDePrueba inicial={{ departamentoId: 1, municipioId: 10 }} permitirTodos />,
    );
    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByTestId('ubicacion-departamento-todos')).toBeTruthy());
    await fireEvent.press(getByTestId('ubicacion-departamento-todos'));

    await waitFor(() => expect(getByTestId('ubicacion-departamento').props.value).toBe('Todos'));
    expect(getByTestId('ubicacion-municipio').props.value).toBe('');
  });

  it('con permitirTodos, "Todos" en municipio conserva el departamento', async () => {
    const { getByTestId } = await renderWithProviders(
      <ControladorDePrueba inicial={{ departamentoId: 1, municipioId: 10 }} permitirTodos />,
    );
    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));

    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByTestId('ubicacion-municipio-todos')).toBeTruthy());
    await fireEvent.press(getByTestId('ubicacion-municipio-todos'));

    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Todos'));
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');
  });
});
