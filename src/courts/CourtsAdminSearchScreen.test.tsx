import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtsAdminSearchScreen } from './CourtsAdminSearchScreen';

jest.mock('./api/courtsApi');

const listarCanchasPorEstadoMock = courtsApi.listarCanchasPorEstado as jest.Mock;
const cambiarEstadoCanchaMock = courtsApi.cambiarEstadoCancha as jest.Mock;

const CANCHA_ACTIVA = {
  id: 'c1',
  nombre: 'Cancha Central',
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

const CANCHA_INACTIVA = { ...CANCHA_ACTIVA, id: 'c2', nombre: 'Cancha Norte', estado: 'INACTIVA' };

function mockPorEstado(activas: unknown[], inactivas: unknown[]) {
  listarCanchasPorEstadoMock.mockImplementation(({ estado }: { estado: string }) =>
    Promise.resolve({ items: estado === 'ACTIVA' ? activas : inactivas, nextCursor: null }),
  );
}

describe('CourtsAdminSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('lista canchas activas e inactivas sin necesidad de escribir un nombre', async () => {
    mockPorEstado([CANCHA_ACTIVA], [CANCHA_INACTIVA]);

    const { getByText } = await renderWithProviders(<CourtsAdminSearchScreen />);

    await waitFor(() => {
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(expect.objectContaining({ estado: 'ACTIVA', nombre: undefined }));
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(expect.objectContaining({ estado: 'INACTIVA', nombre: undefined }));
      expect(getByText('Cancha Central')).toBeTruthy();
      expect(getByText('Cancha Norte')).toBeTruthy();
    });
  });

  it('filtrar por nombre en una sección no afecta la otra', async () => {
    mockPorEstado([CANCHA_ACTIVA], [CANCHA_INACTIVA]);

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await waitFor(() => expect(listarCanchasPorEstadoMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('canchas-admin-activas-nombre'), 'Central');

    await waitFor(() => {
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(expect.objectContaining({ estado: 'ACTIVA', nombre: 'Central' }));
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(expect.objectContaining({ estado: 'INACTIVA', nombre: undefined }));
    });
  });

  it('desactivar una cancha activa llama al PATCH directo', async () => {
    mockPorEstado([CANCHA_ACTIVA], []);
    cambiarEstadoCanchaMock.mockResolvedValue({ ...CANCHA_ACTIVA, estado: 'INACTIVA' });

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await waitFor(() => expect(getByTestId('cancha-admin-toggle-c1')).toBeTruthy());

    await fireEvent.press(getByTestId('cancha-admin-toggle-c1'));

    await waitFor(() => expect(cambiarEstadoCanchaMock).toHaveBeenCalledWith('c1', 'INACTIVA'));
  });

  it('activar una cancha inactiva llama al PATCH directo', async () => {
    mockPorEstado([], [CANCHA_INACTIVA]);
    cambiarEstadoCanchaMock.mockResolvedValue({ ...CANCHA_INACTIVA, estado: 'ACTIVA' });

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await waitFor(() => expect(getByTestId('cancha-admin-toggle-c2')).toBeTruthy());

    await fireEvent.press(getByTestId('cancha-admin-toggle-c2'));

    await waitFor(() => expect(cambiarEstadoCanchaMock).toHaveBeenCalledWith('c2', 'ACTIVA'));
  });

  it('sección de activas sin resultados muestra un estado vacío, sin afectar inactivas', async () => {
    mockPorEstado([], [CANCHA_INACTIVA]);

    const { getByTestId, getByText } = await renderWithProviders(<CourtsAdminSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('canchas-admin-activas-vacio')).toBeTruthy();
      expect(getByText('Cancha Norte')).toBeTruthy();
    });
  });

  it('cargar más en una sección agrega la siguiente página solo a esa sección', async () => {
    listarCanchasPorEstadoMock.mockImplementation(({ estado, cursor }: { estado: string; cursor?: string }) => {
      if (estado === 'ACTIVA' && !cursor) {
        return Promise.resolve({ items: [CANCHA_ACTIVA], nextCursor: 'cursor-2' });
      }
      if (estado === 'ACTIVA' && cursor === 'cursor-2') {
        return Promise.resolve({ items: [{ ...CANCHA_ACTIVA, id: 'c3', nombre: 'Cancha Sur' }], nextCursor: null });
      }
      return Promise.resolve({ items: [CANCHA_INACTIVA], nextCursor: null });
    });

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await waitFor(() => expect(getByTestId('canchas-admin-activas-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('canchas-admin-activas-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('cancha-admin-c1')).toBeTruthy();
      expect(getByTestId('cancha-admin-c3')).toBeTruthy();
    });
  });
});
