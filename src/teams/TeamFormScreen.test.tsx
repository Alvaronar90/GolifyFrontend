import { fireEvent, waitFor } from '@testing-library/react-native';

import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import * as teamsApi from './api/teamsApi';
import { TeamFormScreen } from './TeamFormScreen';

jest.mock('./api/teamsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');

const mockUseRoute = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), replace: mockReplace }),
  useRoute: () => mockUseRoute(),
}));

const crearEquipoMock = teamsApi.crearEquipo as jest.Mock;
const editarEquipoMock = teamsApi.editarEquipo as jest.Mock;
const obtenerEquipoMock = teamsApi.obtenerEquipo as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;
const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;

const DEPARTAMENTOS = [
  { id: 81, codigo: '52', descripcion: 'Nariño' },
  { id: 5, codigo: '05', descripcion: 'Antioquia' },
];
const MUNICIPIOS: Record<number, { id: number; codigo: string; descripcion: string }[]> = {
  81: [{ id: 2874, codigo: '52001', descripcion: 'Pasto' }],
  5: [{ id: 1, codigo: '05001', descripcion: 'Medellín' }],
};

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
async function esperarUbicacion(getByTestId: (id: string) => any, municipio = 'Pasto') {
  await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe(municipio));
}

const EQUIPO_EXISTENTE = {
  id: 't1',
  capitanId: 'u1',
  capitanNombre: 'Ana',
  capitanFotoUrl: null,
  nombre: 'Los Tigres',
  descripcion: null,
  ciudad: 'Pasto',
  departamento: 'Nariño',
  categoria: 'RECREATIVO',
  escudoUrl: null,
  estado: 'ACTIVO',
  visibleEnBusqueda: true,
  creadoEn: '2026-08-01T00:00:00Z',
  actualizadoEn: '2026-08-01T00:00:00Z',
};

describe('TeamFormScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL);
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockImplementation((departamentoId: number) => Promise.resolve(MUNICIPIOS[departamentoId] ?? []));
  });

  it('creación exitosa llama a POST /teams con los datos ingresados', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockResolvedValue(EQUIPO_EXISTENTE);

    const { getByTestId } = await renderWithProviders(<TeamFormScreen />);
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(crearEquipoMock).toHaveBeenCalledWith({
        nombre: 'Los Tigres',
        descripcion: undefined,
        ciudad: 'Pasto',
        departamento: 'Nariño',
        categoria: 'RECREATIVO',
      });
      expect(mockReplace).toHaveBeenCalledWith('TeamDetail', { teamId: 't1' });
    });
  });

  it('permite elegir una categoría distinta a la de por defecto', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockResolvedValue(EQUIPO_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByText('Competitivo'));
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(crearEquipoMock).toHaveBeenCalledWith({
        nombre: 'Los Tigres',
        descripcion: undefined,
        ciudad: 'Pasto',
        departamento: 'Nariño',
        categoria: 'COMPETITIVO',
      });
    });
  });

  it('validación sin nombre bloquea el envío', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);

    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(getByText('El nombre es obligatorio.')).toBeTruthy();
    });
    expect(crearEquipoMock).not.toHaveBeenCalled();
  });

  it('edición precarga los datos existentes', async () => {
    mockUseRoute.mockReturnValue({ params: { teamId: 't1' } });
    obtenerEquipoMock.mockResolvedValue({ equipo: EQUIPO_EXISTENTE, miembros: [] });

    const { getByTestId } = await renderWithProviders(<TeamFormScreen />);

    await waitFor(() => {
      expect(getByTestId('equipo-form-nombre').props.value).toBe('Los Tigres');
    });
  });

  it('editar un equipo existente llama a PUT /teams/{id} con los datos actualizados', async () => {
    mockUseRoute.mockReturnValue({ params: { teamId: 't1' } });
    obtenerEquipoMock.mockResolvedValue({ equipo: EQUIPO_EXISTENTE, miembros: [] });
    editarEquipoMock.mockResolvedValue({ ...EQUIPO_EXISTENTE, nombre: 'Los Leones' });

    const { getByTestId } = await renderWithProviders(<TeamFormScreen />);
    await waitFor(() => expect(getByTestId('equipo-form-nombre').props.value).toBe('Los Tigres'));
    await esperarUbicacion(getByTestId);

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Leones');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(editarEquipoMock).toHaveBeenCalledWith('t1', {
        nombre: 'Los Leones',
        descripcion: undefined,
        ciudad: 'Pasto',
        departamento: 'Nariño',
        categoria: 'RECREATIVO',
      });
    });
  });

  it('creación preselecciona la ubicación del perfil y permite cambiarla', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockResolvedValue(EQUIPO_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await esperarUbicacion(getByTestId);
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await fireEvent.press(getByText('Antioquia'));
    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByText('Medellín')).toBeTruthy());
    await fireEvent.press(getByText('Medellín'));

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(crearEquipoMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: 'Medellín', departamento: 'Antioquia' }));
    });
  });

  it('sin departamento/municipio bloquea el envío con un mensaje', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL, departamentoId: null, departamentoNombre: null, municipioId: null, municipioNombre: null });

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => expect(getByText('Elegí el departamento y el municipio.')).toBeTruthy());
    expect(crearEquipoMock).not.toHaveBeenCalled();
  });

  it('403 muestra un mensaje explicando que se necesita Premium', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockRejectedValue(new ApiError(403, 'Sin permiso'));

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await esperarUbicacion(getByTestId);
    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(getByText('Necesitás Premium para crear o editar equipos.')).toBeTruthy();
    });
  });

  it('error de red muestra un mensaje genérico', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await esperarUbicacion(getByTestId);
    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar el equipo. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
  });
});
