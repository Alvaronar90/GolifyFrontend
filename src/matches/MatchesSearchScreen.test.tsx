import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as matchesApi from './api/matchesApi';
import { MatchesSearchScreen } from './MatchesSearchScreen';

jest.mock('./api/matchesApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarEncuentrosMock = matchesApi.buscarEncuentros as jest.Mock;

const ENCUENTRO_1 = {
  id: 'e1',
  organizadorId: 'u1',
  organizadorNombre: 'Ana',
  organizadorFotoUrl: null,
  reservaId: null,
  canchaId: null,
  titulo: 'Partido amistoso',
  descripcion: null,
  nivel: 'INTERMEDIO',
  cupoMaximo: 4,
  cuposRestantes: 2,
  inicio: '2026-09-01T18:00:00Z',
  fin: '2026-09-01T19:00:00Z',
  estado: 'ABIERTO',
  creadoEn: '2026-08-01T00:00:00Z',
};

const ENCUENTRO_2 = { ...ENCUENTRO_1, id: 'e2', titulo: 'Partido nivel avanzado' };

describe('MatchesSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra los resultados con los filtros elegidos', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_1], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<MatchesSearchScreen />);
    await waitFor(() => expect(getByTestId('encuentro-item-e1')).toBeTruthy());

    await fireEvent.press(getByText('Avanzado'));

    await waitFor(() => {
      expect(buscarEncuentrosMock).toHaveBeenLastCalledWith(expect.objectContaining({ nivel: 'AVANZADO' }));
    });
  });

  it('búsqueda sin filtros no envía fecha ni nivel', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_1], nextCursor: null });

    await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => {
      expect(buscarEncuentrosMock).toHaveBeenCalledWith(expect.objectContaining({ fecha: undefined, nivel: undefined }));
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarEncuentrosMock
      .mockResolvedValueOnce({ items: [ENCUENTRO_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [ENCUENTRO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);
    await waitFor(() => expect(getByTestId('encuentros-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('encuentros-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('encuentro-item-e1')).toBeTruthy();
      expect(getByTestId('encuentro-item-e2')).toBeTruthy();
    });
  });

  it('sin resultados muestra un estado vacío explícito', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('encuentros-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarEncuentrosMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
