import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as adminApi from './api/adminApi';
import { AdminMatchesScreen } from './AdminMatchesScreen';

jest.mock('./api/adminApi');

const buscarEncuentrosAdminMock = adminApi.buscarEncuentrosAdmin as jest.Mock;

const ENCUENTRO_1 = {
  id: 'e1',
  titulo: 'Partido amistoso',
  estado: 'ABIERTO' as const,
  inicio: '2026-09-10T18:00:00Z',
  fin: '2026-09-10T19:00:00Z',
};

const ENCUENTRO_2 = { ...ENCUENTRO_1, id: 'e2', titulo: 'Partido cancelado', estado: 'CANCELADO' as const };

describe('AdminMatchesScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('sin filtros muestra encuentros en cualquier estado', async () => {
    buscarEncuentrosAdminMock.mockResolvedValue({ items: [ENCUENTRO_1, ENCUENTRO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminMatchesScreen />);

    await waitFor(() => {
      expect(getByTestId('admin-encuentro-e1')).toBeTruthy();
      expect(getByTestId('admin-encuentro-e2')).toBeTruthy();
    });
  });

  it('búsqueda sin filtros no envía fecha ni rango horario', async () => {
    buscarEncuentrosAdminMock.mockResolvedValue({ items: [], nextCursor: null });

    await renderWithProviders(<AdminMatchesScreen />);

    await waitFor(() => {
      expect(buscarEncuentrosAdminMock).toHaveBeenCalledWith(
        expect.objectContaining({ fecha: undefined, horaDesde: undefined, horaHasta: undefined }),
      );
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarEncuentrosAdminMock
      .mockResolvedValueOnce({ items: [ENCUENTRO_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [ENCUENTRO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminMatchesScreen />);
    await waitFor(() => expect(getByTestId('admin-encuentros-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-encuentros-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('admin-encuentro-e1')).toBeTruthy();
      expect(getByTestId('admin-encuentro-e2')).toBeTruthy();
    });
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarEncuentrosAdminMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminMatchesScreen />);

    await waitFor(() => {
      expect(getByTestId('admin-encuentros-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarEncuentrosAdminMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<AdminMatchesScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
