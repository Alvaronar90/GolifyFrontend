import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as matchesApi from './api/matchesApi';
import { MyMatchesScreen } from './MyMatchesScreen';

jest.mock('./api/matchesApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisEncuentrosMock = matchesApi.obtenerMisEncuentros as jest.Mock;

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_BASICO' as const, email: 'ana@test.com', estado: 'ACTIVA' };

const ENCUENTRO_ORGANIZADOR = {
  id: 'e1',
  organizadorId: 'u1',
  organizadorNombre: 'Ana',
  organizadorFotoUrl: null,
  reservaId: null,
  canchaId: null,
  titulo: 'Mi encuentro',
  descripcion: null,
  nivel: 'RECREATIVO',
  cupoMaximo: 4,
  cuposRestantes: 3,
  inicio: '2026-09-01T18:00:00Z',
  fin: '2026-09-01T19:00:00Z',
  estado: 'ABIERTO',
  creadoEn: '2026-08-01T00:00:00Z',
  miRol: 'ORGANIZADOR',
};

const ENCUENTRO_PARTICIPANTE = {
  ...ENCUENTRO_ORGANIZADOR,
  id: 'e2',
  titulo: 'Encuentro ajeno',
  miRol: 'PARTICIPANTE',
  inicio: '2026-09-05T18:00:00Z',
};

describe('MyMatchesScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
  });

  it('muestra los encuentros propios con el rol, nivel y estado correspondiente', async () => {
    obtenerMisEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_ORGANIZADOR, ENCUENTRO_PARTICIPANTE] });

    const { getByText } = await renderWithProviders(<MyMatchesScreen />);

    await waitFor(() => {
      expect(getByText('Organizador — Recreativo — Abierto')).toBeTruthy();
      expect(getByText('Participante — Recreativo — Abierto')).toBeTruthy();
    });
  });

  it('muestra el filtro por fecha sin filtrar hasta que se elige una', async () => {
    obtenerMisEncuentrosMock.mockResolvedValue({ items: [ENCUENTRO_ORGANIZADOR, ENCUENTRO_PARTICIPANTE] });

    const { getByTestId, getByText, queryByTestId } = await renderWithProviders(<MyMatchesScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-encuentros-fecha')).toBeTruthy();
      expect(getByText('Mi encuentro')).toBeTruthy();
      expect(getByText('Encuentro ajeno')).toBeTruthy();
    });
    expect(queryByTestId('mis-encuentros-limpiar-fecha')).toBeNull();
  });

  it('estado vacío cuando no organiza ni participa en ningún encuentro', async () => {
    obtenerMisEncuentrosMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<MyMatchesScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-encuentros-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerMisEncuentrosMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MyMatchesScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
