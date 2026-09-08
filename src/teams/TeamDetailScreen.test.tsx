import { fireEvent, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as teamsApi from './api/teamsApi';
import { TeamDetailScreen } from './TeamDetailScreen';

jest.mock('./api/teamsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { teamId: 't1' } }),
}));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  MediaTypeOptions: { Images: 'Images' },
}));

const obtenerEquipoMock = teamsApi.obtenerEquipo as jest.Mock;
const salirDeEquipoMock = teamsApi.salirDeEquipo as jest.Mock;
const expulsarMiembroMock = teamsApi.expulsarMiembro as jest.Mock;
const disolverEquipoMock = teamsApi.disolverEquipo as jest.Mock;
const subirEscudoEquipoMock = teamsApi.subirEscudoEquipo as jest.Mock;
const requestPermisoMock = ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock;
const launchGaleriaMock = ImagePicker.launchImageLibraryAsync as jest.Mock;

const IMAGEN_SELECCIONADA = {
  canceled: false,
  assets: [{ uri: 'file://escudo.jpg', fileName: 'escudo.jpg', mimeType: 'image/jpeg' }],
};

function equipoDetalle(overrides: Partial<Record<string, unknown>> = {}, miembros: any[] = []) {
  return {
    equipo: {
      id: 't1',
      capitanId: 'u1',
      capitanNombre: 'Ana',
      capitanFotoUrl: null,
      nombre: 'Los Tigres',
      descripcion: null,
      ciudad: 'Pasto',
      departamento: 'Nariño',
      categoria: 'RECREATIVO',
      escudoUrl: null,
      estado: 'ACTIVO',
      visibleEnBusqueda: true,
      creadoEn: '2026-08-01T00:00:00Z',
      actualizadoEn: '2026-08-01T00:00:00Z',
      ...overrides,
    },
    miembros,
  };
}

const SESION_CAPITAN = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };
const SESION_MIEMBRO = { ...SESION_CAPITAN, usuarioId: 'u2' };

describe('TeamDetailScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_MIEMBRO, hidratada: true });
    requestPermisoMock.mockResolvedValue({ granted: true });
  });

  it('muestra la categoría del equipo', async () => {
    obtenerEquipoMock.mockResolvedValue(equipoDetalle({ categoria: 'COMPETITIVO' }, []));

    const { getByText } = await renderWithProviders(<TeamDetailScreen />);

    await waitFor(() => expect(getByText('Categoría: Competitivo')).toBeTruthy());
  });

  it('un miembro no capitán no ve la opción de cambiar el escudo', async () => {
    obtenerEquipoMock.mockResolvedValue(
      equipoDetalle({}, [
        { usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' },
        { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, rol: 'MIEMBRO' },
      ]),
    );

    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-salir')).toBeTruthy());

    expect(queryByTestId('equipo-cambiar-escudo')).toBeNull();
  });

  it('el capitán sube un nuevo escudo', async () => {
    useSessionStore.setState({ sesion: SESION_CAPITAN, hidratada: true });
    obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));
    launchGaleriaMock.mockResolvedValue(IMAGEN_SELECCIONADA);
    subirEscudoEquipoMock.mockResolvedValue({ ...equipoDetalle().equipo, escudoUrl: 'https://cdn.test/escudo.jpg' });

    const { getByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-cambiar-escudo')).toBeTruthy());

    await fireEvent.press(getByTestId('equipo-cambiar-escudo'));

    await waitFor(() => {
      expect(subirEscudoEquipoMock).toHaveBeenCalledWith('t1', { uri: 'file://escudo.jpg', nombre: 'escudo.jpg', tipo: 'image/jpeg' });
    });
  });

  it('formato de escudo no soportado muestra un mensaje específico', async () => {
    useSessionStore.setState({ sesion: SESION_CAPITAN, hidratada: true });
    obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));
    launchGaleriaMock.mockResolvedValue(IMAGEN_SELECCIONADA);
    subirEscudoEquipoMock.mockRejectedValue(new ApiError(400, 'Formato no soportado'));

    const { getByTestId, getByText } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-cambiar-escudo')).toBeTruthy());

    await fireEvent.press(getByTestId('equipo-cambiar-escudo'));

    await waitFor(() => {
      expect(getByText('El archivo no es una imagen soportada o supera el tamaño máximo permitido.')).toBeTruthy();
    });
  });

  it('muestra el roster completo con nombres', async () => {
    obtenerEquipoMock.mockResolvedValue(
      equipoDetalle({}, [
        { usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' },
        { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, rol: 'MIEMBRO' },
      ]),
    );

    const { getByTestId } = await renderWithProviders(<TeamDetailScreen />);

    await waitFor(() => {
      expect(getByTestId('miembro-u1')).toBeTruthy();
      expect(getByTestId('miembro-u2')).toBeTruthy();
    });
  });

  it('miembro sin perfil completado muestra un estado por defecto', async () => {
    obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u2', nombre: null, fotoUrl: null, rol: 'MIEMBRO' }]));

    const { getByText } = await renderWithProviders(<TeamDetailScreen />);

    await waitFor(() => {
      expect(getByText(/Jugador sin perfil completado/)).toBeTruthy();
    });
  });

  it('equipo disuelto no ofrece acciones de gestión', async () => {
    useSessionStore.setState({ sesion: SESION_CAPITAN, hidratada: true });
    obtenerEquipoMock.mockResolvedValue(equipoDetalle({ estado: 'DISUELTO' }, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));

    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-estado')).toBeTruthy());

    expect(queryByTestId('equipo-editar')).toBeNull();
    expect(queryByTestId('equipo-disolver')).toBeNull();
    expect(queryByTestId('equipo-salir')).toBeNull();
  });

  it('equipo inexistente (404) muestra "no disponible"', async () => {
    obtenerEquipoMock.mockRejectedValue(new ApiError(404, 'No encontrado'));

    const { getByText } = await renderWithProviders(<TeamDetailScreen />);

    await waitFor(() => {
      expect(getByText('Este equipo no está disponible.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerEquipoMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TeamDetailScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('un miembro no capitán puede salir del equipo', async () => {
    obtenerEquipoMock.mockResolvedValue(
      equipoDetalle({}, [
        { usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' },
        { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, rol: 'MIEMBRO' },
      ]),
    );
    salirDeEquipoMock.mockResolvedValue({});

    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-salir')).toBeTruthy());
    expect(queryByTestId('equipo-editar')).toBeNull();

    await fireEvent.press(getByTestId('equipo-salir'));

    await waitFor(() => {
      expect(salirDeEquipoMock).toHaveBeenCalled();
    });
  });

  it('el capitán no ve la opción de salir', async () => {
    useSessionStore.setState({ sesion: SESION_CAPITAN, hidratada: true });
    obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));

    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-editar')).toBeTruthy());
    expect(queryByTestId('equipo-salir')).toBeNull();
  });

  it('el capitán puede expulsar a un miembro', async () => {
    useSessionStore.setState({ sesion: SESION_CAPITAN, hidratada: true });
    obtenerEquipoMock.mockResolvedValue(
      equipoDetalle({}, [
        { usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' },
        { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, rol: 'MIEMBRO' },
      ]),
    );
    expulsarMiembroMock.mockResolvedValue({});

    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('miembro-expulsar-u2')).toBeTruthy());
    expect(queryByTestId('miembro-expulsar-u1')).toBeNull();

    await fireEvent.press(getByTestId('miembro-expulsar-u2'));

    await waitFor(() => {
      expect(expulsarMiembroMock).toHaveBeenCalledWith('t1', 'u2');
    });
  });

  it('un miembro no capitán no ve la opción de expulsar', async () => {
    obtenerEquipoMock.mockResolvedValue(
      equipoDetalle({}, [
        { usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' },
        { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, rol: 'MIEMBRO' },
      ]),
    );

    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamDetailScreen />);
    await waitFor(() => expect(getByTestId('equipo-salir')).toBeTruthy());
    expect(queryByTestId('miembro-expulsar-u1')).toBeNull();
    expect(queryByTestId('miembro-expulsar-u2')).toBeNull();
  });

  describe('disolución', () => {
    beforeEach(() => {
      useSessionStore.setState({ sesion: SESION_CAPITAN, hidratada: true });
    });

    it('pide confirmación antes de disolver', async () => {
      obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));

      const { getByTestId } = await renderWithProviders(<TeamDetailScreen />);
      await waitFor(() => expect(getByTestId('equipo-disolver')).toBeTruthy());

      await fireEvent.press(getByTestId('equipo-disolver'));

      await waitFor(() => {
        expect(getByTestId('equipo-confirmar-disolucion')).toBeTruthy();
      });
      expect(disolverEquipoMock).not.toHaveBeenCalled();
    });

    it('disolución exitosa', async () => {
      obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));
      disolverEquipoMock.mockResolvedValue({});

      const { getByTestId } = await renderWithProviders(<TeamDetailScreen />);
      await waitFor(() => expect(getByTestId('equipo-disolver')).toBeTruthy());

      await fireEvent.press(getByTestId('equipo-disolver'));
      await fireEvent.press(getByTestId('equipo-confirmar-disolucion-boton'));

      await waitFor(() => {
        expect(disolverEquipoMock).toHaveBeenCalled();
      });
    });

    it('409 ya disuelto muestra un mensaje específico', async () => {
      obtenerEquipoMock.mockResolvedValue(equipoDetalle({}, [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, rol: 'CAPITAN' }]));
      disolverEquipoMock.mockRejectedValue(new ApiError(409, 'Ya disuelto'));

      const { getByTestId, getByText } = await renderWithProviders(<TeamDetailScreen />);
      await waitFor(() => expect(getByTestId('equipo-disolver')).toBeTruthy());

      await fireEvent.press(getByTestId('equipo-disolver'));
      await fireEvent.press(getByTestId('equipo-confirmar-disolucion-boton'));

      await waitFor(() => {
        expect(getByText('Este equipo ya estaba disuelto.')).toBeTruthy();
      });
    });
  });
});
