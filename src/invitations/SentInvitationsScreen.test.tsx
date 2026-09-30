import { fireEvent, waitFor } from '@testing-library/react-native';

import * as playersApi from '../players/api/playersApi';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as invitationsApi from './api/invitationsApi';
import { SentInvitationsScreen } from './SentInvitationsScreen';

jest.mock('./api/invitationsApi');
jest.mock('../players/api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { encuentroId: 'e1' } }),
}));

const obtenerEnviadasMock = invitationsApi.obtenerEnviadas as jest.Mock;
const enviarInvitacionMock = invitationsApi.enviarInvitacion as jest.Mock;
const cancelarInvitacionMock = invitationsApi.cancelarInvitacion as jest.Mock;
const enviarInvitacionAEquipoMock = invitationsApi.enviarInvitacionAEquipo as jest.Mock;

const RECEPTOR_UUID = '11111111-2222-4333-8444-555555555555';

const buscarJugadoresMock = playersApi.buscarJugadores as jest.Mock;

/** El receptor se elige con el buscador por nombre (ya no se tipea su id). */
async function elegirJugador(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('invitaciones-receptor-id'), 'Luis');
  await waitFor(() => expect(getByTestId(`invitaciones-receptor-id-resultado-${RECEPTOR_UUID}`)).toBeTruthy());
  await fireEvent.press(getByTestId(`invitaciones-receptor-id-resultado-${RECEPTOR_UUID}`));
}
const EQUIPO_UUID = '99999999-8888-4777-8666-555555555555';

const INVITACION_ENVIADA = {
  id: 'i1',
  tipoObjetivo: 'ENCUENTRO',
  objetivoId: 'e1',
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

describe('SentInvitationsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    buscarJugadoresMock.mockResolvedValue([{ usuarioId: RECEPTOR_UUID, nombre: 'Luis', fotoUrl: null }]);
    obtenerEnviadasMock.mockResolvedValue({ items: [] });
  });

  it('envío exitoso muestra la nueva invitación', async () => {
    enviarInvitacionMock.mockResolvedValue(INVITACION_ENVIADA);

    const { getByTestId } = await renderWithProviders(<SentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('invitaciones-enviar'));

    await waitFor(() => {
      expect(enviarInvitacionMock).toHaveBeenCalledWith({ tipoObjetivo: 'ENCUENTRO', objetivoId: 'e1', receptorId: RECEPTOR_UUID });
    });
  });

  it('409 receptor ya participa muestra un mensaje específico', async () => {
    const error = new ApiError(409, 'Ya participa');
    error.codigo = 'RECEPTOR_YA_PARTICIPA';
    enviarInvitacionMock.mockRejectedValue(error);

    const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('Ese jugador ya participa en el encuentro.')).toBeTruthy();
    });
  });

  it('409 invitación duplicada muestra un mensaje específico', async () => {
    const error = new ApiError(409, 'Duplicada');
    error.codigo = 'INVITACION_PENDIENTE_DUPLICADA';
    enviarInvitacionMock.mockRejectedValue(error);

    const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('Ya le enviaste una invitación pendiente a ese jugador.')).toBeTruthy();
    });
  });

  it('422 autoinvitación muestra un mensaje específico', async () => {
    enviarInvitacionMock.mockRejectedValue(new ApiError(422, 'Autoinvitación'));

    const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

    await elegirJugador(getByTestId);
    await fireEvent.press(getByTestId('invitaciones-enviar'));

    await waitFor(() => {
      expect(getByText('No podés invitarte a vos mismo.')).toBeTruthy();
    });
  });

  it('cancelar una invitación enviada', async () => {
    obtenerEnviadasMock.mockResolvedValueOnce({ items: [INVITACION_ENVIADA] }).mockResolvedValue({ items: [{ ...INVITACION_ENVIADA, estado: 'CANCELADA' }] });
    cancelarInvitacionMock.mockResolvedValue({ ...INVITACION_ENVIADA, estado: 'CANCELADA' });

    const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
    await waitFor(() => expect(getByTestId('invitacion-cancelar-i1')).toBeTruthy());

    await fireEvent.press(getByTestId('invitacion-cancelar-i1'));

    await waitFor(() => {
      expect(cancelarInvitacionMock).toHaveBeenCalledWith('i1');
      expect(getByText('Luis — CANCELADA')).toBeTruthy();
    });
  });

  it('error de red al cargar muestra mensaje con opción de reintentar', async () => {
    obtenerEnviadasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<SentInvitationsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  describe('envío a un equipo completo', () => {
    it('envío exitoso muestra la cantidad de invitaciones creadas', async () => {
      enviarInvitacionAEquipoMock.mockResolvedValue({
        invitacionesCreadas: [INVITACION_ENVIADA, { ...INVITACION_ENVIADA, id: 'i2' }],
        miembrosOmitidos: [],
      });

      const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
      await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

      await fireEvent.changeText(getByTestId('convocar-equipo-id'), EQUIPO_UUID);
      await fireEvent.press(getByTestId('convocar-equipo-enviar'));

      await waitFor(() => {
        expect(enviarInvitacionAEquipoMock).toHaveBeenCalledWith({ objetivoId: 'e1', equipoId: EQUIPO_UUID });
        expect(getByText('Se enviaron 2 invitación(es).')).toBeTruthy();
      });
    });

    it('miembros omitidos se muestran con su motivo', async () => {
      enviarInvitacionAEquipoMock.mockResolvedValue({
        invitacionesCreadas: [INVITACION_ENVIADA],
        miembrosOmitidos: [
          { usuarioId: 'u2', motivo: 'YA_PARTICIPA' },
          { usuarioId: 'u3', motivo: 'INVITACION_PENDIENTE_EXISTENTE' },
          { usuarioId: 'u4', motivo: 'USUARIO_INACTIVO' },
        ],
      });

      const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
      await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

      await fireEvent.changeText(getByTestId('convocar-equipo-id'), EQUIPO_UUID);
      await fireEvent.press(getByTestId('convocar-equipo-enviar'));

      await waitFor(() => {
        expect(getByText('u2: ya participa en el encuentro')).toBeTruthy();
        expect(getByText('u3: ya tiene una invitación pendiente')).toBeTruthy();
        expect(getByText('u4: tiene la cuenta inactiva')).toBeTruthy();
      });
    });

    it('409 ningún miembro elegible muestra un mensaje específico', async () => {
      enviarInvitacionAEquipoMock.mockRejectedValue(new ApiError(409, 'Ningún miembro del equipo es elegible para esta invitación'));

      const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
      await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

      await fireEvent.changeText(getByTestId('convocar-equipo-id'), EQUIPO_UUID);
      await fireEvent.press(getByTestId('convocar-equipo-enviar'));

      await waitFor(() => {
        expect(
          getByText('Ningún miembro de ese equipo puede ser invitado (ya participan, tienen invitación pendiente o su cuenta está inactiva).'),
        ).toBeTruthy();
      });
    });

    it('404 equipo inexistente muestra un mensaje específico', async () => {
      enviarInvitacionAEquipoMock.mockRejectedValue(new ApiError(404, 'Equipo no encontrado'));

      const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
      await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

      await fireEvent.changeText(getByTestId('convocar-equipo-id'), EQUIPO_UUID);
      await fireEvent.press(getByTestId('convocar-equipo-enviar'));

      await waitFor(() => {
        expect(getByText('Ese equipo no existe.')).toBeTruthy();
      });
    });

    it('409 equipo disuelto muestra un mensaje distinto del de ningún elegible', async () => {
      enviarInvitacionAEquipoMock.mockRejectedValue(new ApiError(409, 'El equipo no está activo'));

      const { getByTestId, getByText } = await renderWithProviders(<SentInvitationsScreen />);
      await waitFor(() => expect(getByTestId('invitaciones-enviadas-vacio')).toBeTruthy());

      await fireEvent.changeText(getByTestId('convocar-equipo-id'), EQUIPO_UUID);
      await fireEvent.press(getByTestId('convocar-equipo-enviar'));

      await waitFor(() => {
        expect(getByText('Ese equipo ya no está activo (disuelto).')).toBeTruthy();
      });
    });
  });
});
