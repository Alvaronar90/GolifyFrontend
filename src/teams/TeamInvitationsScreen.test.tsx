import { fireEvent, waitFor } from '@testing-library/react-native';

import * as playersApi from '../players/api/playersApi';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as invitationsApi from '../invitations/api/invitationsApi';
import { TeamInvitationsScreen } from './TeamInvitationsScreen';

jest.mock('../invitations/api/invitationsApi');
jest.mock('../players/api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { teamId: 't1' } }),
}));

const obtenerEnviadasMock = invitationsApi.obtenerEnviadas as jest.Mock;
const enviarInvitacionMock = invitationsApi.enviarInvitacion as jest.Mock;
const cancelarInvitacionMock = invitationsApi.cancelarInvitacion as jest.Mock;

const RECEPTOR_UUID = '11111111-2222-4333-8444-555555555555';

const buscarJugadoresMock = playersApi.buscarJugadores as jest.Mock;

/** El receptor se elige con el buscador por nombre (ya no se tipea su id). */
async function elegirJugador(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('equipo-invitaciones-receptor-id'), 'Luis');
  await waitFor(() => expect(getByTestId(`equipo-invitaciones-receptor-id-resultado-${RECEPTOR_UUID}`)).toBeTruthy());
  await fireEvent.press(getByTestId(`equipo-invitaciones-receptor-id-resultado-${RECEPTOR_UUID}`));
}

const INVITACION = {
  id: 'i1',
  tipoObjetivo: 'EQUIPO',
  objetivoId: 't1',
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

describe('TeamInvitationsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    buscarJugadoresMock.mockResolvedValue([{ usuarioId: RECEPTOR_UUID, nombre: 'Luis', fotoUrl: null }]);
    obtenerEnviadasMock.mockResolvedValue({ items: [] });
  });

  it('envío exitoso llama a POST /invitations con tipoObjetivo EQUIPO', async () => {
    enviarInvitacionMock.mockResolvedValue(INVITACION);

    const { getByTestId } = await renderWithProviders(<TeamInvitationsScreen />);
    await waitFor(() => expect(getByTestId('equipo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('equipo-invitaciones-enviar'));

    await waitFor(() => {
      expect(enviarInvitacionMock).toHaveBeenCalledWith({ tipoObjetivo: 'EQUIPO', objetivoId: 't1', receptorId: RECEPTOR_UUID });
    });
  });

  it('409 receptor ya miembro muestra un mensaje específico', async () => {
    const error = new ApiError(409, 'Ya es miembro');
    error.codigo = 'RECEPTOR_YA_PARTICIPA';
    enviarInvitacionMock.mockRejectedValue(error);

    const { getByTestId, getByText } = await renderWithProviders(<TeamInvitationsScreen />);
    await waitFor(() => expect(getByTestId('equipo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('equipo-invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('Ese jugador ya es miembro del equipo.')).toBeTruthy();
    });
  });

  it('409 invitación duplicada muestra un mensaje específico', async () => {
    const error = new ApiError(409, 'Duplicada');
    error.codigo = 'INVITACION_PENDIENTE_DUPLICADA';
    enviarInvitacionMock.mockRejectedValue(error);

    const { getByTestId, getByText } = await renderWithProviders(<TeamInvitationsScreen />);
    await waitFor(() => expect(getByTestId('equipo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('equipo-invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('Ya le enviaste una invitación pendiente a ese jugador.')).toBeTruthy();
    });
  });

  it('409 equipo disuelto muestra un mensaje específico', async () => {
    enviarInvitacionMock.mockRejectedValue(new ApiError(409, 'Equipo no vigente'));

    const { getByTestId, getByText } = await renderWithProviders(<TeamInvitationsScreen />);
    await waitFor(() => expect(getByTestId('equipo-invitaciones-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('equipo-invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('El equipo ya no está activo.')).toBeTruthy();
    });
  });

  it('cancelar una invitación enviada', async () => {
    obtenerEnviadasMock.mockResolvedValueOnce({ items: [INVITACION] }).mockResolvedValue({ items: [{ ...INVITACION, estado: 'CANCELADA' }] });
    cancelarInvitacionMock.mockResolvedValue({ ...INVITACION, estado: 'CANCELADA' });

    const { getByTestId, getByText } = await renderWithProviders(<TeamInvitationsScreen />);
    await waitFor(() => expect(getByTestId('equipo-invitacion-cancelar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('equipo-invitacion-cancelar-i1'));

    await waitFor(() => {
      expect(cancelarInvitacionMock).toHaveBeenCalledWith('i1');
      expect(getByText('Luis — CANCELADA')).toBeTruthy();
    });
  });

  it('error de red al cargar muestra mensaje con opción de reintentar', async () => {
    obtenerEnviadasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TeamInvitationsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('no ofrece el modo de envío a un equipo completo (solo lo usa matches)', async () => {
    const { getByTestId, queryByTestId } = await renderWithProviders(<TeamInvitationsScreen />);
    await waitFor(() => expect(getByTestId('equipo-invitaciones-vacio')).toBeTruthy());

    expect(queryByTestId('convocar-equipo-id')).toBeNull();
    expect(queryByTestId('convocar-equipo-enviar')).toBeNull();
  });
});
