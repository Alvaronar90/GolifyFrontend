import { fireEvent, waitFor } from '@testing-library/react-native';

import * as invitationsApi from '../invitations/api/invitationsApi';
import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as matchesApi from './api/matchesApi';
import { MatchCreateScreen } from './MatchCreateScreen';

jest.mock('./api/matchesApi');
jest.mock('../invitations/api/invitationsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');

const mockUseRoute = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), replace: mockReplace }),
  useRoute: () => mockUseRoute(),
}));

const crearEncuentroMock = matchesApi.crearEncuentro as jest.Mock;
const obtenerCanchasDisponiblesMock = matchesApi.obtenerCanchasDisponibles as jest.Mock;
const enviarInvitacionMock = invitationsApi.enviarInvitacion as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;
const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;
const buscarJugadoresMock = playersApi.buscarJugadores as jest.Mock;

const ENCUENTRO_CREADO = { id: 'e1', titulo: 'Partido', estado: 'ABIERTO' };

const CANCHA = { id: 'c1', nombre: 'Cancha Central', direccion: 'Calle 1', departamentoId: 81, municipioId: 2874 };

const PERFIL = {
  usuarioId: 'u1',
  nombre: 'Ana',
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

const SESION = {
  accessToken: 'a',
  refreshToken: 'r',
  usuarioId: 'u1',
  rol: 'JUGADOR_PREMIUM' as const,
  email: 'ana@test.com',
  estado: 'ACTIVA',
};

type GetByTestId = (id: string) => any;

async function elegirEnSelect(getByTestId: GetByTestId, testID: string, valor: string) {
  await fireEvent.press(getByTestId(testID));
  await waitFor(() => expect(getByTestId(`${testID}-opcion-${valor}`)).toBeTruthy());
  await fireEvent.press(getByTestId(`${testID}-opcion-${valor}`));
}

/** Espera a que la ubicación del perfil y las canchas disponibles carguen, y elige la cancha. */
async function elegirCancha(getByTestId: GetByTestId) {
  await waitFor(() => expect(getByTestId('encuentro-cancha-c1')).toBeTruthy());
  await fireEvent.press(getByTestId('encuentro-cancha-c1'));
}

describe('MatchCreateScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    mockUseRoute.mockReturnValue({ params: {} });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL);
    obtenerDepartamentosMock.mockResolvedValue([{ id: 81, codigo: '52', descripcion: 'Nariño' }]);
    obtenerMunicipiosMock.mockResolvedValue([{ id: 2874, codigo: '52001', descripcion: 'Pasto' }]);
    obtenerCanchasDisponiblesMock.mockResolvedValue([CANCHA]);
    crearEncuentroMock.mockResolvedValue(ENCUENTRO_CREADO);
  });

  it('con reserva hereda cancha, horario y ubicación (no los pide) y va a la lista de encuentros', async () => {
    mockUseRoute.mockReturnValue({ params: { reservaId: 'r1' } });

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchCreateScreen />);
    expect(queryByTestId('encuentro-fecha')).toBeNull();
    expect(queryByTestId('ubicacion-departamento')).toBeNull();

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Partido', reservaId: 'r1' }));
      expect(mockReplace).toHaveBeenCalledWith('MyMatches');
    });
    expect(crearEncuentroMock.mock.calls[0][0].canchaId).toBeUndefined();
    expect(obtenerCanchasDisponiblesMock).not.toHaveBeenCalled();
  });

  it('sin reserva preselecciona la ubicación del perfil, lista canchas disponibles y envía todos los campos', async () => {
    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchCreateScreen />);

    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));
    expect(queryByTestId('encuentro-aviso-reserva-informal')).toBeNull();
    await elegirCancha(getByTestId);
    expect(obtenerCanchasDisponiblesMock).toHaveBeenCalledWith(expect.objectContaining({ municipioId: 2874 }));
    // Elegida la cancha, se avisa que la reserva queda informal hasta el pago formal.
    expect(getByTestId('encuentro-aviso-reserva-informal')).toBeTruthy();

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(
        expect.objectContaining({
          titulo: 'Partido',
          nivel: 'ENTRENAMIENTO',
          cupoMaximo: 10,
          canchaId: 'c1',
          departamentoId: 81,
          municipioId: 2874,
          rangoEdad: 'LIBRE',
          genero: 'MIXTO',
          tipoInvitacion: 'ABIERTA',
          inicio: expect.any(String),
          fin: expect.any(String),
        }),
      );
      expect(mockReplace).toHaveBeenCalledWith('MyMatches');
    });
    expect(enviarInvitacionMock).not.toHaveBeenCalled();
  });

  it('sin cancha elegida bloquea el envío con un mensaje', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await waitFor(() => expect(getByTestId('encuentro-cancha-c1')).toBeTruthy());

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => expect(getByText('Elegí una cancha disponible.')).toBeTruthy());
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('sin canchas disponibles en esa franja lo indica', async () => {
    obtenerCanchasDisponiblesMock.mockResolvedValue([]);

    const { getByTestId } = await renderWithProviders(<MatchCreateScreen />);

    await waitFor(() => expect(getByTestId('encuentro-canchas-vacio')).toBeTruthy());
  });

  it('sin ubicación en el perfil no consulta canchas y bloquea el envío', async () => {
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL, departamentoId: null, departamentoNombre: null, municipioId: null, municipioNombre: null });

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => expect(getByText('Elegí el departamento y el municipio del encuentro.')).toBeTruthy());
    expect(obtenerCanchasDisponiblesMock).not.toHaveBeenCalled();
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('nivel, rango de edad, género y tipo de invitación se eligen con selects', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);

    await fireEvent.press(getByTestId('encuentro-rango-edad'));
    // Cada categoría muestra la edad que comprende.
    await waitFor(() => expect(getByText('Juvenil (14 a 18 años)')).toBeTruthy());
    expect(getByText('Infantil (0 a 13 años)')).toBeTruthy();
    expect(getByText('Senior (50 años en adelante)')).toBeTruthy();
    await fireEvent.press(getByTestId('encuentro-rango-edad-opcion-JUVENIL'));

    await elegirEnSelect(getByTestId, 'encuentro-nivel', 'COMPETITIVO');
    await elegirEnSelect(getByTestId, 'encuentro-genero', 'FEMENINO');

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(
        expect.objectContaining({ nivel: 'COMPETITIVO', rangoEdad: 'JUVENIL', genero: 'FEMENINO', edadMinima: undefined }),
      );
    });
  });

  it('rango Personalizada habilita desde/hasta y los envía', async () => {
    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);
    expect(queryByTestId('encuentro-edad-minima')).toBeNull();

    await elegirEnSelect(getByTestId, 'encuentro-rango-edad', 'PERSONALIZADO');
    await fireEvent.changeText(getByTestId('encuentro-edad-minima'), '20');
    await fireEvent.changeText(getByTestId('encuentro-edad-maxima'), '35');
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(expect.objectContaining({ rangoEdad: 'PERSONALIZADO', edadMinima: 20, edadMaxima: 35 }));
    });
  });

  it('rango Personalizada con desde >= hasta bloquea el envío', async () => {
    const { getByTestId } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);

    await elegirEnSelect(getByTestId, 'encuentro-rango-edad', 'PERSONALIZADO');
    await fireEvent.changeText(getByTestId('encuentro-edad-minima'), '40');
    await fireEvent.changeText(getByTestId('encuentro-edad-maxima'), '30');
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => expect(getByTestId('encuentro-edad-error')).toBeTruthy());
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('encuentro cerrado: busca jugadores por nombre y les envía la invitación al crear', async () => {
    buscarJugadoresMock.mockResolvedValue([{ usuarioId: 'u9', nombre: 'Luis Pérez', fotoUrl: null }]);
    enviarInvitacionMock.mockResolvedValue({ id: 'i1' });

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);
    expect(queryByTestId('encuentro-invitados')).toBeNull();

    await elegirEnSelect(getByTestId, 'encuentro-tipo-invitacion', 'CERRADA');
    await fireEvent.changeText(getByTestId('encuentro-invitados-buscar'), 'Luis');
    await waitFor(() => expect(getByTestId('encuentro-invitados-buscar-resultado-u9')).toBeTruthy());
    await fireEvent.press(getByTestId('encuentro-invitados-buscar-resultado-u9'));
    expect(getByTestId('encuentro-invitados-buscar-seleccionado-u9')).toBeTruthy();

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(expect.objectContaining({ tipoInvitacion: 'CERRADA' }));
      expect(enviarInvitacionMock).toHaveBeenCalledWith({ tipoObjetivo: 'ENCUENTRO', objetivoId: 'e1', receptorId: 'u9' });
      expect(mockReplace).toHaveBeenCalledWith('MyMatches');
    });
  });

  it('cupo menor a 2 bloquea el envío en cliente', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.changeText(getByTestId('encuentro-cupo'), '1');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => expect(getByText('El cupo máximo debe ser un número entero de al menos 2.')).toBeTruthy());
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('409 (cancha tomada mientras tanto) muestra un mensaje específico y no navega', async () => {
    crearEncuentroMock.mockRejectedValue(new ApiError(409, 'Ese horario de la cancha ya está reservado'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() =>
      expect(
        getByText('La cancha ya no está disponible en ese horario, o la reserva ya tiene un encuentro. Elegí otra opción.'),
      ).toBeTruthy(),
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('error de red muestra un mensaje genérico', async () => {
    crearEncuentroMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await elegirCancha(getByTestId);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => expect(getByText('No se pudo crear el encuentro. Revisá tu conexión e intentá de nuevo.')).toBeTruthy());
  });
});
