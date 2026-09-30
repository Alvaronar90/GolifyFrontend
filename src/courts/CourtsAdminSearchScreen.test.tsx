import { fireEvent, waitFor } from '@testing-library/react-native';

import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtsAdminSearchScreen } from './CourtsAdminSearchScreen';

jest.mock('./api/courtsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');

const listarCanchasPorEstadoMock = courtsApi.listarCanchasPorEstado as jest.Mock;
const cambiarEstadoCanchaMock = courtsApi.cambiarEstadoCancha as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;
const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;

const SESION_ADMIN = {
  accessToken: 'a',
  refreshToken: 'r',
  usuarioId: 'admin-1',
  rol: 'ADMIN' as const,
  email: 'admin@test.com',
  estado: 'ACTIVA',
};

const PERFIL_PASTO = {
  usuarioId: 'admin-1',
  nombre: 'Admin',
  generoBase: null,
  juegaMixto: false,
  departamentoId: 81,
  departamentoNombre: 'Nariño',
  municipioId: 2874,
  municipioNombre: 'Pasto',
  nivelPreferido: null,
  fotoUrl: null,
  edad: 30,
};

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
    useSessionStore.setState({ sesion: null, hidratada: true });
    obtenerDepartamentosMock.mockResolvedValue([
      { id: 81, codigo: '52', descripcion: 'Nariño' },
      { id: 65, codigo: '05', descripcion: 'Antioquia' },
    ]);
    obtenerMunicipiosMock.mockResolvedValue([{ id: 2874, codigo: '52001', descripcion: 'Pasto' }]);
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

  it('el filtro principal arranca con la ubicación del perfil y aplica a ambas secciones', async () => {
    useSessionStore.setState({ sesion: SESION_ADMIN, hidratada: true });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_PASTO);
    mockPorEstado([CANCHA_ACTIVA], [CANCHA_INACTIVA]);

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);

    await waitFor(() => {
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'ACTIVA', departamentoId: 81, municipioId: 2874 }),
      );
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'INACTIVA', departamentoId: 81, municipioId: 2874 }),
      );
    });
    // Nunca se consulta sin ubicación antes de resolver el perfil.
    expect(listarCanchasPorEstadoMock).not.toHaveBeenCalledWith(expect.objectContaining({ departamentoId: undefined }));
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');
  });

  it('cambiar el departamento del filtro principal vuelve a consultar ambas secciones', async () => {
    mockPorEstado([CANCHA_ACTIVA], [CANCHA_INACTIVA]);

    const { getByTestId, getByText } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await waitFor(() => expect(listarCanchasPorEstadoMock).toHaveBeenCalled());
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Todos');

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Antioquia')).toBeTruthy());
    await fireEvent.press(getByText('Antioquia'));

    await waitFor(() => {
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'ACTIVA', departamentoId: 65, municipioId: undefined }),
      );
      expect(listarCanchasPorEstadoMock).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'INACTIVA', departamentoId: 65, municipioId: undefined }),
      );
    });
  });

  it('contraer una sección oculta su lista y su filtro de nombre, sin afectar la otra', async () => {
    mockPorEstado([CANCHA_ACTIVA], [CANCHA_INACTIVA]);

    const { getByTestId, queryByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await waitFor(() => expect(getByTestId('cancha-admin-c1')).toBeTruthy());

    await fireEvent.press(getByTestId('canchas-admin-activas-contraer'));

    expect(queryByTestId('cancha-admin-c1')).toBeNull();
    expect(queryByTestId('canchas-admin-activas-nombre')).toBeNull();
    expect(getByTestId('cancha-admin-c2')).toBeTruthy();

    await fireEvent.press(getByTestId('canchas-admin-activas-contraer'));

    await waitFor(() => expect(getByTestId('cancha-admin-c1')).toBeTruthy());
    expect(getByTestId('canchas-admin-activas-nombre')).toBeTruthy();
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
