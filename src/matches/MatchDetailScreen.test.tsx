import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as attendanceApi from '../attendance/api/attendanceApi';
import * as matchesApi from './api/matchesApi';
import { MatchDetailScreen } from './MatchDetailScreen';

jest.mock('./api/matchesApi');
jest.mock('../attendance/api/attendanceApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { encuentroId: 'e1' } }),
}));

const obtenerEncuentroMock = matchesApi.obtenerEncuentro as jest.Mock;
const unirseAEncuentroMock = matchesApi.unirseAEncuentro as jest.Mock;
const salirDeEncuentroMock = matchesApi.salirDeEncuentro as jest.Mock;
const cancelarEncuentroMock = matchesApi.cancelarEncuentro as jest.Mock;
const obtenerAsistenciaEncuentroMock = attendanceApi.obtenerAsistenciaEncuentro as jest.Mock;
const confirmarAsistenciaPropiaMock = attendanceApi.confirmarAsistenciaPropia as jest.Mock;
const confirmarAsistenciaOrganizadorMock = attendanceApi.confirmarAsistenciaOrganizador as jest.Mock;

function encuentroDeSobra(overrides: Partial<Record<string, unknown>> = {}) {
  const enTresHoras = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
  return {
    id: 'e1',
    organizadorId: 'u1',
    organizadorNombre: 'Ana',
    organizadorFotoUrl: null,
    reservaId: null,
    canchaId: null,
    titulo: 'Partido',
    descripcion: null,
    nivel: 'RECREATIVO',
    cupoMaximo: 4,
    cuposRestantes: 2,
    inicio: enTresHoras,
    fin: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    estado: 'ABIERTO',
    creadoEn: '2026-08-01T00:00:00Z',
    municipioId: null,
    rangoEdad: null,
    edadMinima: null,
    edadMaxima: null,
    genero: 'MIXTO',
    tipoInvitacion: 'ABIERTA',
    participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }],
    ...overrides,
  };
}

const SESION_ORGANIZADOR = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_BASICO' as const, email: 'ana@test.com', estado: 'ACTIVA' };
const SESION_TERCERO = { ...SESION_ORGANIZADOR, usuarioId: 'u3' };

describe('MatchDetailScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_TERCERO, hidratada: true });
    obtenerAsistenciaEncuentroMock.mockResolvedValue({ encuentroId: 'e1', registros: [] });
  });

  it('un jugador que no participa puede unirse con cupo disponible', async () => {
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra());
    unirseAEncuentroMock.mockResolvedValue(encuentroDeSobra({ cuposRestantes: 1 }));

    const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-unirse')).toBeTruthy());

    await fireEvent.press(getByTestId('encuentro-unirse'));

    await waitFor(() => {
      expect(unirseAEncuentroMock).toHaveBeenCalled();
    });
  });

  it('409 al unirse (cupo lleno) muestra un mensaje específico', async () => {
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra());
    unirseAEncuentroMock.mockRejectedValue(new ApiError(409, 'Sin cupo'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-unirse')).toBeTruthy());

    await fireEvent.press(getByTestId('encuentro-unirse'));

    await waitFor(() => {
      expect(getByText('Esa acción ya no es posible — el encuentro cambió de estado o el cupo se llenó.')).toBeTruthy();
    });
  });

  it('un participante que no es organizador puede salir', async () => {
    useSessionStore.setState({ sesion: { ...SESION_TERCERO, usuarioId: 'u2' }, hidratada: true });
    obtenerEncuentroMock.mockResolvedValue(
      encuentroDeSobra({ participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
    );
    salirDeEncuentroMock.mockResolvedValue(encuentroDeSobra());

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-salir')).toBeTruthy());
    expect(queryByTestId('encuentro-unirse')).toBeNull();

    await fireEvent.press(getByTestId('encuentro-salir'));

    await waitFor(() => {
      expect(salirDeEncuentroMock).toHaveBeenCalled();
    });
  });

  it('el organizador no ve la opción de salir, pero sí la de cancelar', async () => {
    useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra());

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-cancelar')).toBeTruthy());
    expect(queryByTestId('encuentro-salir')).toBeNull();
  });

  it('un participante que no es organizador no ve la opción de cancelar', async () => {
    useSessionStore.setState({ sesion: { ...SESION_TERCERO, usuarioId: 'u2' }, hidratada: true });
    obtenerEncuentroMock.mockResolvedValue(
      encuentroDeSobra({ participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
    );

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-salir')).toBeTruthy());
    expect(queryByTestId('encuentro-cancelar')).toBeNull();
  });

  it('encuentro REALIZADO es de solo lectura', async () => {
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ estado: 'REALIZADO' }));

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-estado')).toBeTruthy());

    expect(queryByTestId('encuentro-unirse')).toBeNull();
    expect(queryByTestId('encuentro-salir')).toBeNull();
    expect(queryByTestId('encuentro-cancelar')).toBeNull();
  });

  it('encuentro SUSPENDIDO explica el motivo y es de solo lectura', async () => {
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ estado: 'SUSPENDIDO' }));

    const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);

    await waitFor(() => {
      expect(getByTestId('encuentro-suspendido')).toBeTruthy();
    });
  });

  it('muestra género, rango de edad y tipo de invitación', async () => {
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ genero: 'FEMENINO', rangoEdad: 'PERSONALIZADO', edadMinima: 18, edadMaxima: 30 }));

    const { getByText } = await renderWithProviders(<MatchDetailScreen />);

    await waitFor(() => {
      expect(getByText('Género: Femenino')).toBeTruthy();
      expect(getByText('Rango de edad: Personalizado (18-30 años)')).toBeTruthy();
      expect(getByText(/Invitación: Abierta/)).toBeTruthy();
    });
  });

  it('un encuentro CERRADA no muestra "Unirse" aunque haya cupo', async () => {
    obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ tipoInvitacion: 'CERRADA' }));

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
    await waitFor(() => expect(getByTestId('encuentro-tipo-invitacion')).toBeTruthy());

    expect(queryByTestId('encuentro-unirse')).toBeNull();
  });

  it('encuentro inexistente (404) muestra "no disponible"', async () => {
    obtenerEncuentroMock.mockRejectedValue(new ApiError(404, 'No encontrado'));

    const { getByText } = await renderWithProviders(<MatchDetailScreen />);

    await waitFor(() => {
      expect(getByText('Este encuentro no está disponible.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerEncuentroMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MatchDetailScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  describe('cancelación', () => {
    beforeEach(() => {
      useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
    });

    it('cancelar sin tocar la reserva vinculada', async () => {
      obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ reservaId: 'r1' }));
      cancelarEncuentroMock.mockResolvedValue({ encuentro: encuentroDeSobra({ estado: 'CANCELADO', reservaId: 'r1' }), reservaCancelada: false, reservaTardia: null });

      const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('encuentro-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('encuentro-cancelar'));
      await fireEvent.press(getByTestId('encuentro-confirmar-cancelacion-boton'));

      await waitFor(() => {
        expect(cancelarEncuentroMock).toHaveBeenCalledWith('e1', false);
      });
    });

    it('cancelar arrastrando la reserva vinculada', async () => {
      obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ reservaId: 'r1' }));
      cancelarEncuentroMock.mockResolvedValue({ encuentro: encuentroDeSobra({ estado: 'CANCELADO', reservaId: 'r1' }), reservaCancelada: true, reservaTardia: false });

      const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('encuentro-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('encuentro-cancelar'));
      await fireEvent.press(getByTestId('encuentro-cancelar-reserva-tambien'));
      await fireEvent.press(getByTestId('encuentro-confirmar-cancelacion-boton'));

      await waitFor(() => {
        expect(cancelarEncuentroMock).toHaveBeenCalledWith('e1', true);
      });
    });

    it('advierte cancelación tardía de la reserva si empieza en menos de 2 horas', async () => {
      const enUnaHora = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra({ reservaId: 'r1', inicio: enUnaHora }));

      const { getByTestId, getByText } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('encuentro-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('encuentro-cancelar'));
      await fireEvent.press(getByTestId('encuentro-cancelar-reserva-tambien'));

      await waitFor(() => {
        expect(getByText(/se marcará como tardía/)).toBeTruthy();
      });
      expect(cancelarEncuentroMock).not.toHaveBeenCalled();
    });

    it('403 al cancelar muestra un mensaje específico', async () => {
      obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra());
      cancelarEncuentroMock.mockRejectedValue(new ApiError(403, 'No es el organizador'));

      const { getByTestId, getByText } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('encuentro-cancelar')).toBeTruthy());

      await fireEvent.press(getByTestId('encuentro-cancelar'));
      await fireEvent.press(getByTestId('encuentro-confirmar-cancelacion-boton'));

      await waitFor(() => {
        expect(getByText('No tenés permiso para cancelar este encuentro.')).toBeTruthy();
      });
    });
  });

  describe('asistencia', () => {
    it('sin REALIZADO no consulta ni muestra la sección de asistencia', async () => {
      obtenerEncuentroMock.mockResolvedValue(encuentroDeSobra());

      const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('encuentro-unirse')).toBeTruthy());

      expect(queryByTestId('asistencia-confirmar-si')).toBeNull();
      expect(obtenerAsistenciaEncuentroMock).not.toHaveBeenCalled();
    });

    it('participante confirma su propia asistencia', async () => {
      useSessionStore.setState({ sesion: { ...SESION_TERCERO, usuarioId: 'u2' }, hidratada: true });
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({ estado: 'REALIZADO', participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [
          { usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: true, estadoFinal: 'ASISTIO' },
          { usuarioId: 'u2', confirmadoJugador: null, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
        ],
      });
      confirmarAsistenciaPropiaMock.mockResolvedValue({ usuarioId: 'u2', confirmadoJugador: true, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' });

      const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('asistencia-confirmar-si')).toBeTruthy());

      await fireEvent.press(getByTestId('asistencia-confirmar-si'));

      await waitFor(() => {
        expect(confirmarAsistenciaPropiaMock).toHaveBeenCalledWith('e1', { asistio: true });
      });
    });

    it('un participante ya confirmado no ve la acción de confirmar', async () => {
      useSessionStore.setState({ sesion: { ...SESION_TERCERO, usuarioId: 'u2' }, hidratada: true });
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({ estado: 'REALIZADO', participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [
          { usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: true, estadoFinal: 'ASISTIO' },
          { usuarioId: 'u2', confirmadoJugador: true, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
        ],
      });

      const { getByTestId, queryByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('asistencia-mi-estado')).toBeTruthy());

      expect(queryByTestId('asistencia-confirmar-si')).toBeNull();
    });

    it('409 al confirmar muestra un mensaje específico', async () => {
      useSessionStore.setState({ sesion: { ...SESION_TERCERO, usuarioId: 'u2' }, hidratada: true });
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({ estado: 'REALIZADO', participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [
          { usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: true, estadoFinal: 'ASISTIO' },
          { usuarioId: 'u2', confirmadoJugador: null, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
        ],
      });
      confirmarAsistenciaPropiaMock.mockRejectedValue(new ApiError(409, 'Ya confirmado'));

      const { getByTestId, getByText } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('asistencia-confirmar-si')).toBeTruthy());

      await fireEvent.press(getByTestId('asistencia-confirmar-si'));

      await waitFor(() => {
        expect(getByText('Ya no podés confirmar tu asistencia (ya la confirmaste, o venció la ventana de 24 horas).')).toBeTruthy();
      });
    });

    it('el organizador confirma a varios participantes con el checklist', async () => {
      useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({ estado: 'REALIZADO', participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [
          { usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
          { usuarioId: 'u2', confirmadoJugador: null, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
        ],
      });
      confirmarAsistenciaOrganizadorMock.mockResolvedValue({ actualizados: ['u1', 'u2'], conflictos: [] });

      const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('asistencia-checklist-u1-si')).toBeTruthy());

      await fireEvent.press(getByTestId('asistencia-checklist-u1-si'));
      await fireEvent.press(getByTestId('asistencia-checklist-u2-no'));
      await fireEvent.press(getByTestId('asistencia-checklist-guardar'));

      await waitFor(() => {
        expect(confirmarAsistenciaOrganizadorMock).toHaveBeenCalledWith('e1', {
          registros: expect.arrayContaining([
            { usuarioId: 'u1', asistio: true },
            { usuarioId: 'u2', asistio: false },
          ]),
        });
      });
    });

    it('un reenvío parcial muestra los conflictos devueltos por el backend', async () => {
      useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({ estado: 'REALIZADO', participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }, { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false }] }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [
          { usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
          { usuarioId: 'u2', confirmadoJugador: null, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
        ],
      });
      confirmarAsistenciaOrganizadorMock.mockResolvedValue({ actualizados: ['u2'], conflictos: ['u1'] });

      const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('asistencia-checklist-u1-si')).toBeTruthy());

      await fireEvent.press(getByTestId('asistencia-checklist-u1-si'));
      await fireEvent.press(getByTestId('asistencia-checklist-u2-si'));
      await fireEvent.press(getByTestId('asistencia-checklist-guardar'));

      await waitFor(() => {
        expect(getByTestId('asistencia-checklist-u1-conflicto')).toBeTruthy();
      });
    });

    it('error de red al guardar el checklist no pierde las selecciones ya hechas', async () => {
      useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({ estado: 'REALIZADO', participantes: [{ usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true }] }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [{ usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' }],
      });
      confirmarAsistenciaOrganizadorMock.mockRejectedValue(new Error('network down'));

      const { getByTestId, getByText } = await renderWithProviders(<MatchDetailScreen />);
      await waitFor(() => expect(getByTestId('asistencia-checklist-u1-si')).toBeTruthy());

      await fireEvent.press(getByTestId('asistencia-checklist-u1-si'));
      await fireEvent.press(getByTestId('asistencia-checklist-guardar'));

      await waitFor(() => {
        expect(getByText('No se pudo guardar la asistencia. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
      });
      expect(getByTestId('asistencia-checklist-u1-si')).toBeTruthy();
    });

    it('muestra estados de asistencia distinguibles en la lista de participantes', async () => {
      obtenerEncuentroMock.mockResolvedValue(
        encuentroDeSobra({
          estado: 'REALIZADO',
          participantes: [
            { usuarioId: 'u1', nombre: 'Ana', fotoUrl: null, esOrganizador: true },
            { usuarioId: 'u2', nombre: 'Luis', fotoUrl: null, esOrganizador: false },
            { usuarioId: 'u3', nombre: 'Marta', fotoUrl: null, esOrganizador: false },
          ],
        }),
      );
      obtenerAsistenciaEncuentroMock.mockResolvedValue({
        encuentroId: 'e1',
        registros: [
          { usuarioId: 'u1', confirmadoJugador: true, confirmadoOrganizador: true, estadoFinal: 'ASISTIO' },
          { usuarioId: 'u2', confirmadoJugador: null, confirmadoOrganizador: null, estadoFinal: 'PENDIENTE' },
          { usuarioId: 'u3', confirmadoJugador: true, confirmadoOrganizador: false, estadoFinal: 'DISCREPANCIA_NO_CONFIRMADO' },
        ],
      });

      const { getByTestId } = await renderWithProviders(<MatchDetailScreen />);

      await waitFor(() => {
        expect(getByTestId('participante-u1-asistencia').props.children).toBe('Asistió');
        expect(getByTestId('participante-u2-asistencia').props.children).toBe('Pendiente');
        expect(getByTestId('participante-u3-asistencia').props.children).toBe('Discrepancia');
      });
    });
  });
});
