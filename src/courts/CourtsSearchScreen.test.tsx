import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as locationsApi from '../locations/api/locationsApi';
import * as courtsApi from './api/courtsApi';
import { CourtsSearchScreen } from './CourtsSearchScreen';

jest.mock('./api/courtsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarCanchasMock = courtsApi.buscarCanchas as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;

const DEPARTAMENTOS = [{ id: 81, codigo: '52', descripcion: 'Nariño' }];
const MUNICIPIOS_NARINO = [{ id: 2874, codigo: '52001', descripcion: 'Pasto' }];

const CANCHA_1 = {
  id: 'c1',
  nombre: 'Cancha El Bosque',
  descripcion: null,
  direccion: 'Calle 1',
  departamentoId: 81,
  departamentoNombre: 'Nariño',
  municipioId: 2874,
  municipioNombre: 'Pasto',
  estado: 'ACTIVA',
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Ana',
  duenoFotoUrl: null,
};

const CANCHA_2 = { ...CANCHA_1, id: 'c2', nombre: 'Cancha Centro' };

async function seleccionarUbicacion(getByTestId: (id: string) => any, getByText: (text: string) => any) {
  await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
  await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
  await fireEvent.press(getByText('Nariño'));
  await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
  await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
  await fireEvent.press(getByText('Pasto'));
}

describe('CourtsSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockResolvedValue(MUNICIPIOS_NARINO);
  });

  it('sin municipio seleccionado no busca y muestra un estado vacío explicativo', async () => {
    const { getByTestId } = await renderWithProviders(<CourtsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('canchas-sin-municipio')).toBeTruthy();
    });
    expect(buscarCanchasMock).not.toHaveBeenCalled();
  });

  it('muestra los resultados de la búsqueda tras seleccionar municipio', async () => {
    buscarCanchasMock.mockResolvedValue({ items: [CANCHA_1], nextCursor: null });

    const { getByText, getByTestId, queryByTestId } = await renderWithProviders(<CourtsSearchScreen />);
    await seleccionarUbicacion(getByTestId, getByText);

    await waitFor(() => {
      expect(getByText('Cancha El Bosque')).toBeTruthy();
    });
    expect(buscarCanchasMock).toHaveBeenCalledWith({ municipioId: 2874, cursor: undefined });
    expect(queryByTestId('canchas-cargar-mas')).toBeNull();
  });

  it('cargar más agrega la siguiente página sin reemplazar la lista', async () => {
    buscarCanchasMock
      .mockResolvedValueOnce({ items: [CANCHA_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [CANCHA_2], nextCursor: null });

    const { getByText, getByTestId } = await renderWithProviders(<CourtsSearchScreen />);
    await seleccionarUbicacion(getByTestId, getByText);

    await waitFor(() => expect(getByTestId('canchas-cargar-mas')).toBeTruthy());
    await fireEvent.press(getByTestId('canchas-cargar-mas'));

    await waitFor(() => {
      expect(getByText('Cancha El Bosque')).toBeTruthy();
      expect(getByText('Cancha Centro')).toBeTruthy();
    });
    expect(buscarCanchasMock).toHaveBeenLastCalledWith({ municipioId: 2874, cursor: 'cursor-2' });
  });

  it('búsqueda sin resultados muestra un estado vacío explícito con el nombre del municipio', async () => {
    buscarCanchasMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<CourtsSearchScreen />);
    await seleccionarUbicacion(getByTestId, getByText);

    await waitFor(() => {
      expect(getByTestId('canchas-vacio')).toBeTruthy();
      expect(getByText('No hay canchas activas en Pasto todavía.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarCanchasMock.mockRejectedValue(new Error('network down'));

    const { getByText, getByTestId } = await renderWithProviders(<CourtsSearchScreen />);
    await seleccionarUbicacion(getByTestId, getByText);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
