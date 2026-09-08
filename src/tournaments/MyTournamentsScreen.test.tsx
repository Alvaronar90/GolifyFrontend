import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as tournamentsApi from './api/tournamentsApi';
import { MyTournamentsScreen } from './MyTournamentsScreen';

jest.mock('./api/tournamentsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisTorneosMock = tournamentsApi.obtenerMisTorneos as jest.Mock;

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };

const TORNEO = {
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
  equiposInscritos: 0,
};

describe('MyTournamentsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
  });

  it('muestra los torneos organizados', async () => {
    obtenerMisTorneosMock.mockResolvedValue({ items: [{ torneo: TORNEO, roles: ['ORGANIZADOR'] }] });

    const { getByTestId, getByText } = await renderWithProviders(<MyTournamentsScreen />);

    await waitFor(() => {
      expect(getByTestId('mi-torneo-tn1')).toBeTruthy();
      expect(getByText(/Organizador/)).toBeTruthy();
    });
  });

  it('muestra un torneo donde participa vía equipo como inscrito', async () => {
    obtenerMisTorneosMock.mockResolvedValue({ items: [{ torneo: TORNEO, roles: ['INSCRITO'] }] });

    const { getByText } = await renderWithProviders(<MyTournamentsScreen />);

    await waitFor(() => expect(getByText(/Inscrito/)).toBeTruthy());
  });

  it('muestra ambos roles cuando organiza y también tiene un equipo inscrito', async () => {
    obtenerMisTorneosMock.mockResolvedValue({ items: [{ torneo: TORNEO, roles: ['ORGANIZADOR', 'INSCRITO'] }] });

    const { getByText } = await renderWithProviders(<MyTournamentsScreen />);

    await waitFor(() => expect(getByText(/Organizador y Inscrito/)).toBeTruthy());
  });

  it('estado vacío cuando no organiza ningún torneo', async () => {
    obtenerMisTorneosMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<MyTournamentsScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-torneos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerMisTorneosMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MyTournamentsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
