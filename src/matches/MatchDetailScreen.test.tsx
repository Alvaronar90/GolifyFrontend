import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as matchesApi from './api/matchesApi';
import { MatchDetailScreen } from './MatchDetailScreen';

jest.mock('./api/matchesApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { encuentroId: 'e1' } }),
}));

const obtenerEncuentroMock = matchesApi.obtenerEncuentro as jest.Mock;
const unirseAEncuentroMock = matchesApi.unirseAEncuentro as jest.Mock;
const salirDeEncuentroMock = matchesApi.salirDeEncuentro as jest.Mock;
const cancelarEncuentroMock = matchesApi.cancelarEncuentro as jest.Mock;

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
    nivel: 'INTERMEDIO',
    cupoMaximo: 4,
    cuposRestantes: 2,
    inicio: enTresHoras,
    fin: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    estado: 'ABIERTO',
    creadoEn: '2026-08-01T00:00:00Z',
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
});
