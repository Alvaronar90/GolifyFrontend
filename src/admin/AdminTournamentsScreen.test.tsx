import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as adminApi from './api/adminApi';
import { AdminTournamentsScreen } from './AdminTournamentsScreen';

jest.mock('./api/adminApi');

const buscarTorneosAdminMock = adminApi.buscarTorneosAdmin as jest.Mock;

const TORNEO_1 = {
  id: 'tn1',
  nombre: 'Copa Golify',
  estado: 'ABIERTO' as const,
  organizadorUsuarioId: 'u1',
  organizadorNombre: 'Ana',
};

const TORNEO_2 = { ...TORNEO_1, id: 'tn2', nombre: 'Liga Barrial', estado: 'CANCELADO' as const };

describe('AdminTournamentsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('sin filtros muestra el listado con cualquier estado', async () => {
    buscarTorneosAdminMock.mockResolvedValue({ items: [TORNEO_1, TORNEO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTournamentsScreen />);

    await waitFor(() => {
      expect(getByTestId('admin-torneo-tn1')).toBeTruthy();
      expect(getByTestId('admin-torneo-tn2')).toBeTruthy();
    });
  });

  it('buscar por nombre llama a la búsqueda con ese filtro', async () => {
    buscarTorneosAdminMock.mockResolvedValue({ items: [TORNEO_1], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTournamentsScreen />);
    await waitFor(() => expect(buscarTorneosAdminMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('admin-torneos-nombre'), 'Copa');

    await waitFor(() => {
      expect(buscarTorneosAdminMock).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Copa' }));
    });
  });

  it('buscar por organizador llama a la búsqueda con ese filtro', async () => {
    buscarTorneosAdminMock.mockResolvedValue({ items: [TORNEO_1], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTournamentsScreen />);
    await waitFor(() => expect(buscarTorneosAdminMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('admin-torneos-organizador'), 'Ana');

    await waitFor(() => {
      expect(buscarTorneosAdminMock).toHaveBeenCalledWith(expect.objectContaining({ organizador: 'Ana' }));
    });
  });

  it('filtrar por estado llama a la búsqueda con ese filtro', async () => {
    buscarTorneosAdminMock.mockResolvedValue({ items: [TORNEO_2], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<AdminTournamentsScreen />);
    await waitFor(() => expect(buscarTorneosAdminMock).toHaveBeenCalled());

    await fireEvent.press(getByTestId('admin-torneos-filtro-estado'));
    await fireEvent.press(getByText('Cancelado'));

    await waitFor(() => {
      expect(buscarTorneosAdminMock).toHaveBeenCalledWith(expect.objectContaining({ estado: 'CANCELADO' }));
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarTorneosAdminMock
      .mockResolvedValueOnce({ items: [TORNEO_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [TORNEO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTournamentsScreen />);
    await waitFor(() => expect(getByTestId('admin-torneos-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-torneos-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('admin-torneo-tn1')).toBeTruthy();
      expect(getByTestId('admin-torneo-tn2')).toBeTruthy();
    });
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarTorneosAdminMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTournamentsScreen />);

    await waitFor(() => {
      expect(getByTestId('admin-torneos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarTorneosAdminMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<AdminTournamentsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
