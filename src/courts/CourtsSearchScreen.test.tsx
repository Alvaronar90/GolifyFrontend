import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtsSearchScreen } from './CourtsSearchScreen';

jest.mock('./api/courtsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarCanchasMock = courtsApi.buscarCanchas as jest.Mock;

const CANCHA_1 = {
  id: 'c1',
  nombre: 'Cancha El Bosque',
  descripcion: null,
  direccion: 'Calle 1',
  ciudad: 'Pasto',
  departamento: 'Nariño',
  estado: 'ACTIVA',
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Ana',
  duenoFotoUrl: null,
};

const CANCHA_2 = { ...CANCHA_1, id: 'c2', nombre: 'Cancha Centro' };

describe('CourtsSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra los resultados de la búsqueda inicial', async () => {
    buscarCanchasMock.mockResolvedValue({ items: [CANCHA_1], nextCursor: null });

    const { getByText, queryByTestId } = await renderWithProviders(<CourtsSearchScreen />);

    await waitFor(() => {
      expect(getByText('Cancha El Bosque')).toBeTruthy();
    });
    expect(queryByTestId('canchas-cargar-mas')).toBeNull();
  });

  it('cargar más agrega la siguiente página sin reemplazar la lista', async () => {
    buscarCanchasMock
      .mockResolvedValueOnce({ items: [CANCHA_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [CANCHA_2], nextCursor: null });

    const { getByText, getByTestId } = await renderWithProviders(<CourtsSearchScreen />);

    await waitFor(() => expect(getByTestId('canchas-cargar-mas')).toBeTruthy());
    await fireEvent.press(getByTestId('canchas-cargar-mas'));

    await waitFor(() => {
      expect(getByText('Cancha El Bosque')).toBeTruthy();
      expect(getByText('Cancha Centro')).toBeTruthy();
    });
    expect(buscarCanchasMock).toHaveBeenLastCalledWith({ ciudad: 'Pasto', cursor: 'cursor-2' });
  });

  it('búsqueda sin resultados muestra un estado vacío explícito', async () => {
    buscarCanchasMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<CourtsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('canchas-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarCanchasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<CourtsSearchScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
