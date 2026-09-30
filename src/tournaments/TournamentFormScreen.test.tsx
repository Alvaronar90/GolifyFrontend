import { fireEvent, waitFor } from '@testing-library/react-native';

import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import * as tournamentsApi from './api/tournamentsApi';
import { TournamentFormScreen } from './TournamentFormScreen';

jest.mock('./api/tournamentsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');

const mockUseRoute = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), replace: mockReplace }),
  useRoute: () => mockUseRoute(),
}));

const crearTorneoMock = tournamentsApi.crearTorneo as jest.Mock;
const editarTorneoMock = tournamentsApi.editarTorneo as jest.Mock;
const obtenerTorneoMock = tournamentsApi.obtenerTorneo as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;
const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;

const DEPARTAMENTOS = [{ id: 81, codigo: '52', descripcion: 'Nariño' }];
const MUNICIPIOS_NARINO = [{ id: 2874, codigo: '52001', descripcion: 'Pasto' }];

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

/** La ubicación se resuelve de forma asíncrona (perfil + catálogo): se espera a verla en el campo. */
async function esperarUbicacion(getByTestId: (id: string) => any) {
  await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));
}

const TORNEO_EXISTENTE = {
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
  formato: 'ELIMINACION_SIMPLE',
  categoria: 'RECREATIVO',
  equiposInscritos: 2,
};

describe('TournamentFormScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL);
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockResolvedValue(MUNICIPIOS_NARINO);
  });

  it('creación exitosa llama a POST /tournaments con los datos ingresados', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearTorneoMock.mockResolvedValue(TORNEO_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.press(getByText('Eliminación simple'));
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(crearTorneoMock).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Copa Verano', ciudad: 'Pasto', departamento: 'Nariño', cupoMaximoEquipos: 4, formato: 'ELIMINACION_SIMPLE' }),
      );
      expect(mockReplace).toHaveBeenCalledWith('TournamentDetail', { tournamentId: 'tn1' });
    });
  });

  it('cupo menor a 2 bloquea el envío en cliente', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.changeText(getByTestId('torneo-form-cupo'), '1');
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(getByText('El cupo máximo debe ser un número entero de al menos 2.')).toBeTruthy();
    });
    expect(crearTorneoMock).not.toHaveBeenCalled();
  });

  it('sin elegir formato bloquea el envío en cliente', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(getByText('Elegí un formato para el torneo.')).toBeTruthy();
    });
    expect(crearTorneoMock).not.toHaveBeenCalled();
  });

  it('edición precarga los datos existentes y muestra el formato de solo lectura', async () => {
    mockUseRoute.mockReturnValue({ params: { tournamentId: 'tn1' } });
    obtenerTorneoMock.mockResolvedValue({ ...TORNEO_EXISTENTE, equipos: [] });

    const { getByTestId, getByText, queryByText } = await renderWithProviders(<TournamentFormScreen />);

    await waitFor(() => {
      expect(getByTestId('torneo-form-nombre').props.value).toBe('Copa Verano');
      expect(getByTestId('torneo-form-cupo').props.value).toBe('8');
      expect(getByText('Eliminación simple')).toBeTruthy();
    });
    // En modo edición no se ofrece el selector interactivo, solo el texto de solo lectura.
    expect(queryByText('Todos contra todos')).toBeNull();
    // La ubicación guardada como texto se reconoce en el catálogo.
    await esperarUbicacion(getByTestId);
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');
  });

  it('sin departamento/municipio bloquea el envío con un mensaje', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL, departamentoId: null, departamentoNombre: null, municipioId: null, municipioNombre: null });

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.press(getByText('Eliminación simple'));
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => expect(getByText('Elegí el departamento y el municipio.')).toBeTruthy());
    expect(crearTorneoMock).not.toHaveBeenCalled();
  });

  it('403 muestra un mensaje explicando el permiso necesario', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearTorneoMock.mockRejectedValue(new ApiError(403, 'Sin permiso'));

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);
    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.press(getByText('Eliminación simple'));
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(getByText('Necesitás ser Premium o dueño de cancha para crear o editar torneos.')).toBeTruthy();
    });
  });

  it('permite elegir una categoría distinta a la de por defecto', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearTorneoMock.mockResolvedValue(TORNEO_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.press(getByText('Eliminación simple'));
    await fireEvent.press(getByText('Competitivo'));
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(crearTorneoMock).toHaveBeenCalledWith(expect.objectContaining({ categoria: 'COMPETITIVO' }));
    });
  });

  it('409 cupo menor a inscritos muestra un mensaje específico', async () => {
    mockUseRoute.mockReturnValue({ params: { tournamentId: 'tn1' } });
    obtenerTorneoMock.mockResolvedValue({ ...TORNEO_EXISTENTE, equipos: [] });
    editarTorneoMock.mockRejectedValue(new ApiError(409, 'Cupo insuficiente'));

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);
    await waitFor(() => expect(getByTestId('torneo-form-nombre').props.value).toBe('Copa Verano'));
    await esperarUbicacion(getByTestId);

    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(getByText('El cupo no puede ser menor a los equipos ya inscritos, o el torneo ya no admite ediciones.')).toBeTruthy();
    });
  });

  it('error de red muestra un mensaje genérico', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearTorneoMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<TournamentFormScreen />);
    await esperarUbicacion(getByTestId);
    await fireEvent.changeText(getByTestId('torneo-form-nombre'), 'Copa Verano');
    await fireEvent.press(getByText('Eliminación simple'));
    await fireEvent.press(getByTestId('torneo-form-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar el torneo. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
  });
});
