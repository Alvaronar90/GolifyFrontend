import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as adminApi from './api/adminApi';
import { AdminTeamsScreen } from './AdminTeamsScreen';

jest.mock('./api/adminApi');

const buscarEquiposAdminMock = adminApi.buscarEquiposAdmin as jest.Mock;

const EQUIPO_1 = {
  id: 't1',
  nombre: 'Los Tigres',
  estado: 'ACTIVO' as const,
  integrantes: 8,
  capitanUsuarioId: 'u1',
  capitanNombre: 'Ana',
  capitanEstadoCuenta: 'ACTIVA' as const,
};

const EQUIPO_2 = { ...EQUIPO_1, id: 't2', nombre: 'Las Águilas', estado: 'DISUELTO' as const };

describe('AdminTeamsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('sin filtros muestra el listado', async () => {
    buscarEquiposAdminMock.mockResolvedValue({ items: [EQUIPO_1, EQUIPO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTeamsScreen />);

    await waitFor(() => {
      expect(getByTestId('admin-equipo-t1')).toBeTruthy();
      expect(getByTestId('admin-equipo-t2')).toBeTruthy();
    });
  });

  it('buscar por nombre llama a la búsqueda con ese filtro', async () => {
    buscarEquiposAdminMock.mockResolvedValue({ items: [EQUIPO_1], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTeamsScreen />);
    await waitFor(() => expect(buscarEquiposAdminMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('admin-equipos-nombre'), 'Tigres');

    await waitFor(() => {
      expect(buscarEquiposAdminMock).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Tigres' }));
    });
  });

  it('filtrar por estado de cuenta del capitán llama a la búsqueda con ese filtro', async () => {
    buscarEquiposAdminMock.mockResolvedValue({ items: [EQUIPO_1], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<AdminTeamsScreen />);
    await waitFor(() => expect(buscarEquiposAdminMock).toHaveBeenCalled());

    await fireEvent.press(getByTestId('admin-equipos-filtro-capitan'));
    await fireEvent.press(getByText('Capitán desactivado'));

    await waitFor(() => {
      expect(buscarEquiposAdminMock).toHaveBeenCalledWith(expect.objectContaining({ capitanEstado: 'DESACTIVADA' }));
    });
  });

  it('rango de integrantes llama a la búsqueda con esos filtros', async () => {
    buscarEquiposAdminMock.mockResolvedValue({ items: [EQUIPO_1], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTeamsScreen />);
    await waitFor(() => expect(buscarEquiposAdminMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('admin-equipos-integrantes-min'), '3');
    await fireEvent.changeText(getByTestId('admin-equipos-integrantes-max'), '10');

    await waitFor(() => {
      expect(buscarEquiposAdminMock).toHaveBeenCalledWith(expect.objectContaining({ integrantesMin: 3, integrantesMax: 10 }));
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarEquiposAdminMock
      .mockResolvedValueOnce({ items: [EQUIPO_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [EQUIPO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTeamsScreen />);
    await waitFor(() => expect(getByTestId('admin-equipos-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-equipos-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('admin-equipo-t1')).toBeTruthy();
      expect(getByTestId('admin-equipo-t2')).toBeTruthy();
    });
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarEquiposAdminMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<AdminTeamsScreen />);

    await waitFor(() => {
      expect(getByTestId('admin-equipos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarEquiposAdminMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<AdminTeamsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
