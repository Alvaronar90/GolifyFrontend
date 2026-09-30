import { fireEvent, waitFor } from '@testing-library/react-native';

import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as subscriptionsApi from '../subscriptions/api/subscriptionsApi';
import * as teamsApi from './api/teamsApi';
import { TeamsSearchScreen } from './TeamsSearchScreen';

jest.mock('./api/teamsApi');
jest.mock('../subscriptions/api/subscriptionsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarEquiposMock = teamsApi.buscarEquipos as jest.Mock;
const obtenerMiSuscripcionMock = subscriptionsApi.obtenerMiSuscripcion as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;
const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;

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

const EQUIPO_1 = {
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

const EQUIPO_2 = { ...EQUIPO_1, id: 't2', nombre: 'Las Águilas' };

const SESION = {
  accessToken: 'a',
  refreshToken: 'r',
  usuarioId: 'u1',
  rol: 'JUGADOR_PREMIUM' as const,
  email: 'ana@test.com',
  estado: 'ACTIVA',
};

describe('TeamsSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL);
    obtenerDepartamentosMock.mockResolvedValue([{ id: 81, codigo: '52', descripcion: 'Nariño' }]);
    obtenerMunicipiosMock.mockResolvedValue([{ id: 2874, codigo: '52001', descripcion: 'Pasto' }]);
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });
  });

  it('muestra el botón "Crear equipo" solo con Premium activo', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({
      usuarioId: 'u1',
      tienePremium: true,
      activadaEn: '2026-08-01T00:00:00Z',
    });
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('equipos-crear')).toBeTruthy();
    });
  });

  it('no muestra el botón "Crear equipo" sin Premium', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { queryByTestId, getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => expect(getByTestId('equipos-vacio')).toBeTruthy());
    expect(queryByTestId('equipos-crear')).toBeNull();
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarEquiposMock
      .mockResolvedValueOnce({ items: [EQUIPO_1], siguienteCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [EQUIPO_2], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(getByTestId('equipos-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('equipos-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('equipo-item-t1')).toBeTruthy();
      expect(getByTestId('equipo-item-t2')).toBeTruthy();
    });
  });

  it('filtrar por categoría llama a la búsqueda con ese filtro', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [EQUIPO_1], siguienteCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalled());

    await fireEvent.press(getByTestId('equipos-filtro-categoria'));
    await fireEvent.press(getByText('Competitivo'));

    await waitFor(() => {
      expect(buscarEquiposMock).toHaveBeenCalledWith(expect.objectContaining({ categoria: 'COMPETITIVO' }));
    });
  });

  it('buscar por nombre llama a la búsqueda con ese filtro', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [EQUIPO_1], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('equipos-buscar-nombre'), 'Tigres');

    await waitFor(() => {
      expect(buscarEquiposMock).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Tigres' }));
    });
  });

  it('preselecciona la ubicación del perfil y busca con ella desde la primera consulta', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalled());
    expect(buscarEquiposMock).toHaveBeenCalledTimes(1);
    expect(buscarEquiposMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: 'Pasto', departamento: 'Nariño' }));
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');
    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));
  });

  it('sin ubicación en el perfil busca sin filtro de ubicación', async () => {
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL, departamentoId: null, departamentoNombre: null, municipioId: null, municipioNombre: null });
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalled());
    expect(buscarEquiposMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: undefined }));
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Todos');
  });

  it('elegir "Todos" en departamento quita el filtro de ubicación', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: 'Pasto' })));

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByTestId('ubicacion-departamento-todos')).toBeTruthy());
    await fireEvent.press(getByTestId('ubicacion-departamento-todos'));

    await waitFor(() => {
      expect(buscarEquiposMock).toHaveBeenLastCalledWith(expect.objectContaining({ ciudad: undefined }));
    });
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('equipos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarEquiposMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
