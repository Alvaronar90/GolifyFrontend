import { fireEvent, waitFor } from '@testing-library/react-native';

import * as playersApi from '../players/api/playersApi';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as invitationsApi from '../invitations/api/invitationsApi';
import { TournamentInvitationsScreen } from './TournamentInvitationsScreen';

jest.mock('../invitations/api/invitationsApi');
jest.mock('../players/api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { tournamentId: 'tn1' } }),
}));

const obtenerEnviadasMock = invitationsApi.obtenerEnviadas as jest.Mock;
const enviarInvitacionMock = invitationsApi.enviarInvitacion as jest.Mock;
const cancelarInvitacionMock = invitationsApi.cancelarInvitacion as jest.Mock;

const RECEPTOR_UUID = '11111111-2222-4333-8444-555555555555';

const buscarJugadoresMock = playersApi.buscarJugadores as jest.Mock;

/** El receptor se elige con el buscador por nombre (ya no se tipea su id). */
async function elegirJugador(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('torneo-invitaciones-receptor-id'), 'Luis');
  await waitFor(() => expect(getByTestId(`torneo-invitaciones-receptor-id-resultado-${RECEPTOR_UUID}`)).toBeTruthy());
  await fireEvent.press(getByTestId(`torneo-invitaciones-receptor-id-resultado-${RECEPTOR_UUID}`));
}

const INVITACION = {
  id: 'i1',
  tipoObjetivo: 'TORNEO',
  objetivoId: 'tn1',
  emisorId: 'u1',
  emisorNombre: 'Ana',
  emisorFotoUrl: null,
  receptorId: RECEPTOR_UUID,
  receptorNombre: 'Luis',
  receptorFotoUrl: null,
  estado: 'PENDIENTE',
  creadoEn: '2026-08-01T00:00:00Z',
  actualizadoEn: '2026-08-01T00:00:00Z',
};

describe('TournamentInvitationsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    buscarJugadoresMock.mockResolvedValue([{ usuarioId: RECEPTOR_UUID, nombre: 'Luis', fotoUrl: null }]);
    obtenerEnviadasMock.mockResolvedValue({ items: [] });
  });

  it('envío exitoso llama a POST /invitations con tipoObjetivo TORNEO', async () => {
    enviarInvitacionMock.mockResolvedValue(INVITACION);

    const { getByTestId } = await renderWithProviders(<TournamentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('torneo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('torneo-invitaciones-enviar'));

    await waitFor(() => {
      expect(enviarInvitacionMock).toHaveBeenCalledWith({ tipoObjetivo: 'TORNEO', objetivoId: 'tn1', receptorId: RECEPTOR_UUID });
    });
  });

  it('409 invitación duplicada muestra un mensaje específico', async () => {
    const error = new ApiError(409, 'Duplicada');
    error.codigo = 'INVITACION_PENDIENTE_DUPLICADA';
    enviarInvitacionMock.mockRejectedValue(error);

    const { getByTestId, getByText } = await renderWithProviders(<TournamentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('torneo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('torneo-invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('Ya le enviaste una invitación pendiente a ese jugador.')).toBeTruthy();
    });
  });

  it('409 torneo no vigente muestra un mensaje específico', async () => {
    enviarInvitacionMock.mockRejectedValue(new ApiError(409, 'Torneo no vigente'));

    const { getByTestId, getByText } = await renderWithProviders(<TournamentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('torneo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('torneo-invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('El torneo ya no admite convocatorias.')).toBeTruthy();
    });
  });

  it('cancelar una invitación enviada', async () => {
    obtenerEnviadasMock.mockResolvedValueOnce({ items: [INVITACION] }).mockResolvedValue({ items: [{ ...INVITACION, estado: 'CANCELADA' }] });
    cancelarInvitacionMock.mockResolvedValue({ ...INVITACION, estado: 'CANCELADA' });

    const { getByTestId, getByText } = await renderWithProviders(<TournamentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('torneo-invitacion-cancelar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('torneo-invitacion-cancelar-i1'));

    await waitFor(() => {
      expect(cancelarInvitacionMock).toHaveBeenCalledWith('i1');
      expect(getByText('Luis — CANCELADA')).toBeTruthy();
    });
  });

  it('error de red al cargar muestra mensaje con opción de reintentar', async () => {
    obtenerEnviadasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TournamentInvitationsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('no ofrece el modo de envío a un equipo completo (solo lo usa matches)', async () => {
    const { getByTestId, queryByTestId } = await renderWithProviders(<TournamentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('torneo-invitaciones-vacio')).toBeTruthy());

    expect(queryByTestId('convocar-equipo-id')).toBeNull();
    expect(queryByTestId('convocar-equipo-enviar')).toBeNull();
  });
});
