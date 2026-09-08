import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as teamsApi from './api/teamsApi';
import { MyTeamsScreen } from './MyTeamsScreen';

jest.mock('./api/teamsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisEquiposMock = teamsApi.obtenerMisEquipos as jest.Mock;

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };

const EQUIPO_BASE = {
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

describe('MyTeamsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
  });

  it('muestra los equipos propios con la relación correspondiente', async () => {
    obtenerMisEquiposMock.mockResolvedValue({
      items: [
        { equipo: EQUIPO_BASE, relacion: 'CAPITAN' },
        { equipo: { ...EQUIPO_BASE, id: 't2', nombre: 'Las Águilas' }, relacion: 'MIEMBRO' },
      ],
    });

    const { getByText } = await renderWithProviders(<MyTeamsScreen />);

    await waitFor(() => {
      expect(getByText('Capitán')).toBeTruthy();
      expect(getByText('Miembro')).toBeTruthy();
    });
  });

  it('estado vacío cuando no capitanea ni integra ningún equipo', async () => {
    obtenerMisEquiposMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<MyTeamsScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-equipos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerMisEquiposMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MyTeamsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
