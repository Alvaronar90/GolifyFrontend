import { fireEvent, waitFor } from '@testing-library/react-native';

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

const obtenerEquipoMock = teamsApi.obtenerEquipo as jest.Mock;
const salirDeEquipoMock = teamsApi.salirDeEquipo as jest.Mock;
const expulsarMiembroMock = teamsApi.expulsarMiembro as jest.Mock;
const disolverEquipoMock = teamsApi.disolverEquipo as jest.Mock;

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
