import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as teamsApi from '../teams/api/teamsApi';
import * as invitationsApi from './api/invitationsApi';
import { InvitationsInboxScreen } from './InvitationsInboxScreen';

jest.mock('./api/invitationsApi');
jest.mock('../teams/api/teamsApi');
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const obtenerBandejaMock = invitationsApi.obtenerBandeja as jest.Mock;
const aceptarInvitacionMock = invitationsApi.aceptarInvitacion as jest.Mock;
const rechazarInvitacionMock = invitationsApi.rechazarInvitacion as jest.Mock;
const obtenerMisEquiposMock = teamsApi.obtenerMisEquipos as jest.Mock;

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };

const EQUIPO_PROPIO_ACTIVO = {
  id: 'eq1',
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
};

const INVITACION_1 = {
  id: 'i1',
  tipoObjetivo: 'ENCUENTRO',
  objetivoId: 'e1',
  emisorId: 'u1',
  emisorNombre: 'Ana',
  emisorFotoUrl: null,
  receptorId: 'u2',
  receptorNombre: 'Luis',
  receptorFotoUrl: null,
  estado: 'PENDIENTE',
  creadoEn: '2026-08-01T00:00:00Z',
  actualizadoEn: '2026-08-01T00:00:00Z',
};

const INVITACION_2 = { ...INVITACION_1, id: 'i2' };

describe('InvitationsInboxScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMisEquiposMock.mockResolvedValue({ items: [] });
  });

  it('muestra las invitaciones recibidas', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [INVITACION_1], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);

    await waitFor(() => {
      expect(getByTestId('invitacion-i1')).toBeTruthy();
    });
  });

  it('filtrar por estado consulta con ese filtro', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [INVITACION_1], siguienteCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(obtenerBandejaMock).toHaveBeenCalled());

    await fireEvent.press(getByTestId('invitaciones-filtro-estado'));
    await fireEvent.press(getByText('Pendientes'));

    await waitFor(() => {
      expect(obtenerBandejaMock).toHaveBeenLastCalledWith(expect.objectContaining({ estado: 'PENDIENTE' }));
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    obtenerBandejaMock
      .mockResolvedValueOnce({ items: [INVITACION_1], siguienteCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [INVITACION_2], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitaciones-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('invitaciones-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('invitacion-i1')).toBeTruthy();
      expect(getByTestId('invitacion-i2')).toBeTruthy();
    });
  });

  it('aceptar una invitación pendiente', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [INVITACION_1], siguienteCursor: null });
    aceptarInvitacionMock.mockResolvedValue({ ...INVITACION_1, estado: 'ACEPTADA' });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-aceptar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-aceptar-i1'));

    await waitFor(() => {
      expect(aceptarInvitacionMock).toHaveBeenCalledWith('i1', undefined);
    });
  });

  it('rechazar una invitación pendiente', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [INVITACION_1], siguienteCursor: null });
    rechazarInvitacionMock.mockResolvedValue({ ...INVITACION_1, estado: 'RECHAZADA' });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-rechazar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-rechazar-i1'));

    await waitFor(() => {
      expect(rechazarInvitacionMock).toHaveBeenCalledWith('i1');
    });
  });

  it('409 al aceptar (cupo lleno) muestra un mensaje explicando que sigue pendiente', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [INVITACION_1], siguienteCursor: null });
    aceptarInvitacionMock.mockRejectedValue(new ApiError(409, 'Cupo lleno'));

    const { getByTestId, getByText } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-aceptar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-aceptar-i1'));

    await waitFor(() => {
      expect(getByText('Esta invitación sigue pendiente — podés reintentar si se libera cupo.')).toBeTruthy();
    });
    expect(getByTestId('invitacion-i1')).toBeTruthy();
  });

  it('emisor sin perfil completado muestra un estado por defecto', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, emisorNombre: null, emisorFotoUrl: null }], siguienteCursor: null });

    const { getByText } = await renderWithProviders(<InvitationsInboxScreen />);

    await waitFor(() => {
      expect(getByText('Jugador sin perfil completado')).toBeTruthy();
    });
  });

  it('bandeja vacía muestra un estado explícito', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);

    await waitFor(() => {
      expect(getByTestId('invitaciones-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerBandejaMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<InvitationsInboxScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('una invitación EQUIPO navega al detalle del equipo, no al de un encuentro', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, tipoObjetivo: 'EQUIPO', objetivoId: 't1' }], siguienteCursor: null });

    const { getByText } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByText('Ir al equipo')).toBeTruthy());

    await fireEvent.press(getByText('Ir al equipo'));

    expect(mockNavigate).toHaveBeenCalledWith('Equipos', { screen: 'TeamDetail', params: { teamId: 't1' } });
  });

  it('una invitación TORNEO navega al detalle del torneo', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, tipoObjetivo: 'TORNEO', objetivoId: 'tn1' }], siguienteCursor: null });

    const { getByText } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByText('Ir al torneo')).toBeTruthy());

    await fireEvent.press(getByText('Ir al torneo'));

    expect(mockNavigate).toHaveBeenCalledWith('Torneos', { screen: 'TournamentDetail', params: { tournamentId: 'tn1' } });
  });

  it('aceptar una invitación TORNEO pide elegir un equipo antes de confirmar', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, tipoObjetivo: 'TORNEO', objetivoId: 'tn1' }], siguienteCursor: null });
    obtenerMisEquiposMock.mockResolvedValue({ items: [{ equipo: EQUIPO_PROPIO_ACTIVO, relacion: 'CAPITAN' }] });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-aceptar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-aceptar-i1'));

    await waitFor(() => {
      expect(getByTestId('invitacion-elegir-equipo-i1')).toBeTruthy();
    });
    expect(aceptarInvitacionMock).not.toHaveBeenCalled();
  });

  it('elegir un equipo envía equipoId en la aceptación', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, tipoObjetivo: 'TORNEO', objetivoId: 'tn1' }], siguienteCursor: null });
    obtenerMisEquiposMock.mockResolvedValue({ items: [{ equipo: EQUIPO_PROPIO_ACTIVO, relacion: 'CAPITAN' }] });
    aceptarInvitacionMock.mockResolvedValue({ ...INVITACION_1, tipoObjetivo: 'TORNEO', estado: 'ACEPTADA' });

    const { getByTestId } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-aceptar-i1')).toBeTruthy());
    await fireEvent.press(getByTestId('invitacion-aceptar-i1'));
    await waitFor(() => expect(getByTestId('invitacion-equipo-i1-eq1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-equipo-i1-eq1'));

    await waitFor(() => {
      expect(aceptarInvitacionMock).toHaveBeenCalledWith('i1', { equipoId: 'eq1' });
    });
  });

  it('400 al aceptar un torneo sin equipo muestra un mensaje pidiendo elegir uno', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, tipoObjetivo: 'ENCUENTRO' }], siguienteCursor: null });
    aceptarInvitacionMock.mockRejectedValue(new ApiError(400, 'Falta equipoId'));

    const { getByTestId, getByText } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-aceptar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-aceptar-i1'));

    await waitFor(() => {
      expect(getByText('Elegí un equipo antes de continuar.')).toBeTruthy();
    });
  });

  it('403 al aceptar un torneo con un equipo que no capitanea muestra un mensaje específico', async () => {
    obtenerBandejaMock.mockResolvedValue({ items: [{ ...INVITACION_1, tipoObjetivo: 'TORNEO', objetivoId: 'tn1' }], siguienteCursor: null });
    obtenerMisEquiposMock.mockResolvedValue({ items: [{ equipo: EQUIPO_PROPIO_ACTIVO, relacion: 'CAPITAN' }] });
    aceptarInvitacionMock.mockRejectedValue(new ApiError(403, 'No es capitán'));

    const { getByTestId, getByText } = await renderWithProviders(<InvitationsInboxScreen />);
    await waitFor(() => expect(getByTestId('invitacion-aceptar-i1')).toBeTruthy());
    await fireEvent.press(getByTestId('invitacion-aceptar-i1'));
    await waitFor(() => expect(getByTestId('invitacion-equipo-i1-eq1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-equipo-i1-eq1'));

    await waitFor(() => {
      expect(getByText('Tenés que elegir un equipo que capitanees.')).toBeTruthy();
    });
  });
});
