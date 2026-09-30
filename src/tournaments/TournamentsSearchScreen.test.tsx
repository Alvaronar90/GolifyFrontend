import { fireEvent, waitFor } from '@testing-library/react-native';

import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as subscriptionsApi from '../subscriptions/api/subscriptionsApi';
import * as tournamentsApi from './api/tournamentsApi';
import { TournamentsSearchScreen } from './TournamentsSearchScreen';

jest.mock('./api/tournamentsApi');
jest.mock('../subscriptions/api/subscriptionsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../players/api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarTorneosMock = tournamentsApi.buscarTorneos as jest.Mock;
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

const TORNEO_1 = {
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
  equiposInscritos: 0,
};

const TORNEO_2 = { ...TORNEO_1, id: 'tn2', nombre: 'Copa Invierno' };

const SESION = {
  accessToken: 'a',
  refreshToken: 'r',
  usuarioId: 'u1',
  rol: 'JUGADOR_PREMIUM' as const,
  email: 'ana@test.com',
  estado: 'ACTIVA',
};

describe('TournamentsSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL);
    obtenerDepartamentosMock.mockResolvedValue([{ id: 81, codigo: '52', descripcion: 'Nariño' }]);
    obtenerMunicipiosMock.mockResolvedValue([{ id: 2874, codigo: '52001', descripcion: 'Pasto' }]);
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });
  });

  it('muestra el botón "Crear torneo" solo con Premium activo', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({
      usuarioId: 'u1',
      tienePremium: true,
      activadaEn: '2026-08-01T00:00:00Z',
    });
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('torneos-crear')).toBeTruthy();
    });
  });

  it('no muestra el botón "Crear torneo" sin Premium', async () => {
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { queryByTestId, getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => expect(getByTestId('torneos-vacio')).toBeTruthy());
    expect(queryByTestId('torneos-crear')).toBeNull();
  });

  it('muestra el botón "Crear torneo" para un dueño de cancha sin Premium', async () => {
    useSessionStore.setState({ sesion: { ...SESION, rol: 'DUENO_CANCHA' }, hidratada: true });
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => expect(getByTestId('torneos-crear')).toBeTruthy());
  });

  it('filtrar por categoría llama a la búsqueda con ese filtro', async () => {
    buscarTorneosMock.mockResolvedValue({ items: [TORNEO_1], siguienteCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<TournamentsSearchScreen />);
    await waitFor(() => expect(buscarTorneosMock).toHaveBeenCalled());

    await fireEvent.press(getByTestId('torneos-filtro-categoria'));
    await fireEvent.press(getByText('Competitivo'));

    await waitFor(() => {
      expect(buscarTorneosMock).toHaveBeenCalledWith(expect.objectContaining({ categoria: 'COMPETITIVO' }));
    });
  });

  it('buscar por nombre llama a la búsqueda con ese filtro', async () => {
    buscarTorneosMock.mockResolvedValue({ items: [TORNEO_1], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);
    await waitFor(() => expect(buscarTorneosMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('torneos-buscar-nombre'), 'Verano');

    await waitFor(() => {
      expect(buscarTorneosMock).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Verano' }));
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarTorneosMock
      .mockResolvedValueOnce({ items: [TORNEO_1], siguienteCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [TORNEO_2], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);
    await waitFor(() => expect(getByTestId('torneos-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('torneos-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('torneo-item-tn1')).toBeTruthy();
      expect(getByTestId('torneo-item-tn2')).toBeTruthy();
    });
  });

  it('preselecciona la ubicación del perfil y busca con ella desde la primera consulta', async () => {
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => expect(buscarTorneosMock).toHaveBeenCalled());
    expect(buscarTorneosMock).toHaveBeenCalledTimes(1);
    expect(buscarTorneosMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: 'Pasto' }));
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Nariño');
    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));
  });

  it('sin ubicación en el perfil busca sin filtro de ubicación', async () => {
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL, departamentoId: null, departamentoNombre: null, municipioId: null, municipioNombre: null });
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => expect(buscarTorneosMock).toHaveBeenCalled());
    expect(buscarTorneosMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: undefined }));
    expect(getByTestId('ubicacion-departamento').props.value).toBe('Todos');
  });

  it('elegir "Todos" en departamento quita el filtro de ubicación', async () => {
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);
    await waitFor(() => expect(buscarTorneosMock).toHaveBeenCalledWith(expect.objectContaining({ ciudad: 'Pasto' })));

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByTestId('ubicacion-departamento-todos')).toBeTruthy());
    await fireEvent.press(getByTestId('ubicacion-departamento-todos'));

    await waitFor(() => {
      expect(buscarTorneosMock).toHaveBeenLastCalledWith(expect.objectContaining({ ciudad: undefined }));
    });
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarTorneosMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('torneos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarTorneosMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TournamentsSearchScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
