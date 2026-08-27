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

function ControladorDePrueba() {
  const [value, setValue] = useState<UbicacionValue>({ departamentoId: null, municipioId: null });
  return <UbicacionSelect value={value} onChange={setValue} />;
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
});
