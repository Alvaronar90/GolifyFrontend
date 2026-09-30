import { fireEvent, waitFor } from '@testing-library/react-native';

import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as subscriptionsApi from '../subscriptions/api/subscriptionsApi';
import * as matchesApi from './api/matchesApi';
import { MatchesSearchScreen } from './MatchesSearchScreen';

jest.mock('./api/matchesApi');
jest.mock('../subscriptions/api/subscriptionsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarEncuentrosMock = matchesApi.buscarEncuentros as jest.Mock;
const obtenerMiSuscripcionMock = subscriptionsApi.obtenerMiSuscripcion as jest.Mock;
const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;

const PERFIL_SIN_UBICACION = {
  usuarioId: 'u1',
  nombre: 'Ana',
  generoBase: null,
  juegaMixto: false,
  departamentoId: null,
  departamentoNombre: null,
  municipioId: null,
  municipioNombre: null,
  nivelPreferido: null,
  fotoUrl: null,
  edad: 30,
};

const ENCUENTRO_1 = {
  id: 'e1',
  organizadorId: 'u1',
  organizadorNombre: 'Ana',
  organizadorFotoUrl: null,
  reservaId: null,
  canchaId: null,
  titulo: 'Partido amistoso',
  descripcion: null,
  nivel: 'RECREATIVO',
  cupoMaximo: 4,
  cuposRestantes: 2,
  inicio: '2026-09-01T18:00:00Z',
  fin: '2026-09-01T19:00:00Z',
  estado: 'ABIERTO',
  creadoEn: '2026-08-01T00:00:00Z',
};

const ENCUENTRO_2 = { ...ENCUENTRO_1, id: 'e2', titulo: 'Partido nivel competitivo' };

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };

describe('MatchesSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: true, activadaEn: '2026-08-01T00:00:00Z' });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_SIN_UBICACION);
    obtenerDepartamentosMock.mockResolvedValue([{ id: 81, codigo: '52', descripcion: 'Nariño' }]);
    obtenerMunicipiosMock.mockResolvedValue([{ id: 2874, codigo: '52001', descripcion: 'Pasto' }]);
  });

  it('preselecciona la ubicación del perfil y busca con ella desde la primera consulta', async () => {
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL_SIN_UBICACION, departamentoId: 81, departamentoNombre: 'Nariño', municipioId: 2874, municipioNombre: 'Pasto' });
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => expect(buscarEncuentrosMock).toHaveBeenCalled());
    expect(buscarEncuentrosMock).toHaveBeenCalledTimes(1);
    expect(buscarEncuentrosMock).toHaveBeenCalledWith(expect.objectContaining({ departamentoId: 81, municipioId: 2874 }));
    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));
  });

  it('filtrar por categoría de edad llama a la búsqueda con ese rango', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_1], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<MatchesSearchScreen />);
    await waitFor(() => expect(buscarEncuentrosMock).toHaveBeenCalled());

    await fireEvent.press(getByTestId('encuentros-filtro-categoria'));
    await waitFor(() => expect(getByText('Juvenil (14 a 18 años)')).toBeTruthy());
    await fireEvent.press(getByTestId('encuentros-filtro-categoria-opcion-JUVENIL'));

    await waitFor(() => {
      expect(buscarEncuentrosMock).toHaveBeenLastCalledWith(expect.objectContaining({ rangoEdad: 'JUVENIL' }));
    });
  });

  it('muestra los resultados con los filtros elegidos', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_1], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<MatchesSearchScreen />);
    await waitFor(() => expect(getByTestId('encuentro-item-e1')).toBeTruthy());

    await fireEvent.press(getByTestId('encuentros-filtro-nivel'));
    await fireEvent.press(getByText('Competitivo'));

    await waitFor(() => {
      expect(buscarEncuentrosMock).toHaveBeenLastCalledWith(expect.objectContaining({ nivel: 'COMPETITIVO' }));
    });
  });

  it('filtrar por género llama a la búsqueda con ese filtro', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_1], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<MatchesSearchScreen />);
    await waitFor(() => expect(getByTestId('encuentro-item-e1')).toBeTruthy());

    await fireEvent.press(getByTestId('encuentros-filtro-genero'));
    await fireEvent.press(getByText('Femenino'));

    await waitFor(() => {
      expect(buscarEncuentrosMock).toHaveBeenLastCalledWith(expect.objectContaining({ genero: 'FEMENINO' }));
    });
  });

  it('muestra el botón "Crear encuentro" con Premium activo', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => expect(getByTestId('encuentros-crear')).toBeTruthy());
  });

  it('no muestra el botón "Crear encuentro" sin Premium ni rol dueño de cancha', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });
    useSessionStore.setState({ sesion: { ...SESION, rol: 'ADMIN' }, hidratada: true });
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { queryByTestId, getByTestId } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => expect(getByTestId('encuentros-vacio')).toBeTruthy());
    expect(queryByTestId('encuentros-crear')).toBeNull();
  });

  it('muestra el botón "Crear encuentro" para un dueño de cancha sin Premium', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });
    useSessionStore.setState({ sesion: { ...SESION, rol: 'DUENO_CANCHA' }, hidratada: true });
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => expect(getByTestId('encuentros-vacio')).toBeTruthy());
    expect(getByTestId('encuentros-crear')).toBeTruthy();
  });

  it('búsqueda sin filtros no envía fecha ni nivel', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_1], nextCursor: null });

    await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => {
      expect(buscarEncuentrosMock).toHaveBeenCalledWith(expect.objectContaining({ fecha: undefined, nivel: undefined }));
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarEncuentrosMock
      .mockResolvedValueOnce({ items: [ENCUENTRO_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [ENCUENTRO_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);
    await waitFor(() => expect(getByTestId('encuentros-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('encuentros-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('encuentro-item-e1')).toBeTruthy();
      expect(getByTestId('encuentro-item-e2')).toBeTruthy();
    });
  });

  it('sin resultados muestra un estado vacío explícito', async () => {
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('encuentros-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarEncuentrosMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MatchesSearchScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
