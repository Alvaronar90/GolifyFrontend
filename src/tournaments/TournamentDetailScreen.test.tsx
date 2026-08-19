import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as tournamentsApi from './api/tournamentsApi';
import { TournamentDetailScreen } from './TournamentDetailScreen';

jest.mock('./api/tournamentsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { tournamentId: 'tn1' } }),
}));

const obtenerTorneoMock = tournamentsApi.obtenerTorneo as jest.Mock;
const cancelarTorneoMock = tournamentsApi.cancelarTorneo as jest.Mock;
const retirarEquipoMock = tournamentsApi.retirarEquipo as jest.Mock;

function torneoDetalle(overrides: Partial<Record<string, unknown>> = {}, equipos: any[] = []) {
  return {
    id: 'tn1',
    organizadorId: 'u1',
    organizadorNombre: 'Ana',
    organizadorFotoUrl: null,
    nombre: 'Copa Verano',
    descripcion: null,
    ciudad: 'Pasto',
    departamento: 'Nariño',
    fechaInicio: '2026-09-01T00:00:00Z',
    cupoMaximoEquipos: 8,
    estado: 'ABIERTO',
    equiposInscritos: equipos.length,
    equipos,
    ...overrides,
  };
}

const SESION_ORGANIZADOR = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };
const SESION_CAPITAN_INSCRITO = { ...SESION_ORGANIZADOR, usuarioId: 'u2' };
const SESION_TERCERO = { ...SESION_ORGANIZADOR, usuarioId: 'u3' };

describe('TournamentDetailScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_TERCERO, hidratada: true });
  });

  it('muestra los equipos inscritos con su capitán', async () => {
    obtenerTorneoMock.mockResolvedValue(
      torneoDetalle({}, [{ equipoId: 'eq1', nombre: 'Los Tigres', capitanId: 'u2', capitanNombre: 'Luis', capitanFotoUrl: null, inscritoEn: '2026-08-01T00:00:00Z' }]),
    );

    const { getByTestId, getByText } = await renderWithProviders(<TournamentDetailScreen />);

    await waitFor(() => {
      expect(getByTestId('torneo-equipo-eq1')).toBeTruthy();
      expect(getByText('Los Tigres')).toBeTruthy();
      expect(getByText('Luis')).toBeTruthy();
    });
  });

  it('torneo suspendido explica el motivo', async () => {
    obtenerTorneoMock.mockResolvedValue(torneoDetalle({ estado: 'SUSPENDIDO' }));

    const { getByTestId } = await renderWithProviders(<TournamentDetailScreen />);

    await waitFor(() => {
      expect(getByTestId('torneo-suspendido')).toBeTruthy();
    });
  });

  it('torneo inexistente (404) muestra "no disponible"', async () => {
    obtenerTorneoMock.mockRejectedValue(new ApiError(404, 'No encontrado'));

    const { getByText } = await renderWithProviders(<TournamentDetailScreen />);

    await waitFor(() => {
      expect(getByText('Este torneo no está disponible.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerTorneoMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TournamentDetailScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  describe('cancelación', () => {
    beforeEach(() => {
      useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
    });

    it('pide confirmación antes de cancelar', async () => {
      obtenerTorneoMock.mockResolvedValue(torneoDetalle());

      const { getByTestId } = await renderWithProviders(<TournamentDetailScreen />);
      await waitFor(() => expect(getByTestId('torneo-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('torneo-cancelar'));

      await waitFor(() => {
        expect(getByTestId('torneo-confirmar-cancelacion')).toBeTruthy();
      });
      expect(cancelarTorneoMock).not.toHaveBeenCalled();
    });

    it('cancelación exitosa', async () => {
      obtenerTorneoMock.mockResolvedValue(torneoDetalle());
      cancelarTorneoMock.mockResolvedValue({ ...torneoDetalle(), estado: 'CANCELADO' });

      const { getByTestId } = await renderWithProviders(<TournamentDetailScreen />);
      await waitFor(() => expect(getByTestId('torneo-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('torneo-cancelar'));
      await fireEvent.press(getByTestId('torneo-confirmar-cancelacion-boton'));

      await waitFor(() => {
        expect(cancelarTorneoMock).toHaveBeenCalled();
      });
    });

    it('409 ya finalizado muestra un mensaje específico', async () => {
      obtenerTorneoMock.mockResolvedValue(torneoDetalle());
      cancelarTorneoMock.mockRejectedValue(new ApiError(409, 'Ya finalizado'));

      const { getByTestId, getByText } = await renderWithProviders(<TournamentDetailScreen />);
      await waitFor(() => expect(getByTestId('torneo-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('torneo-cancelar'));
      await fireEvent.press(getByTestId('torneo-confirmar-cancelacion-boton'));

      await waitFor(() => {
        expect(getByText('Este torneo ya no se puede cancelar.')).toBeTruthy();
      });
    });
  });

  it('el capitán de un equipo inscrito puede retirarlo', async () => {
    useSessionStore.setState({ sesion: SESION_CAPITAN_INSCRITO, hidratada: true });
    obtenerTorneoMock.mockResolvedValue(
      torneoDetalle({}, [{ equipoId: 'eq1', nombre: 'Los Tigres', capitanId: 'u2', capitanNombre: 'Luis', capitanFotoUrl: null, inscritoEn: '2026-08-01T00:00:00Z' }]),
    );
    retirarEquipoMock.mockResolvedValue({ ok: true });

    const { getByTestId } = await renderWithProviders(<TournamentDetailScreen />);
    await waitFor(() => expect(getByTestId('torneo-retirar-equipo')).toBeTruthy());

    await fireEvent.press(getByTestId('torneo-retirar-equipo'));

    await waitFor(() => {
      expect(retirarEquipoMock).toHaveBeenCalledWith('tn1', 'eq1');
    });
  });

  it('un usuario que no capitanea ningún equipo inscrito no ve la opción de retirar', async () => {
    obtenerTorneoMock.mockResolvedValue(
      torneoDetalle({}, [{ equipoId: 'eq1', nombre: 'Los Tigres', capitanId: 'u2', capitanNombre: 'Luis', capitanFotoUrl: null, inscritoEn: '2026-08-01T00:00:00Z' }]),
    );

    const { getByTestId, queryByTestId } = await renderWithProviders(<TournamentDetailScreen />);
    await waitFor(() => expect(getByTestId('torneo-equipo-eq1')).toBeTruthy());
    expect(queryByTestId('torneo-retirar-equipo')).toBeNull();
  });
});
