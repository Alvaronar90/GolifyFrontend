import { waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as tournamentsApi from './api/tournamentsApi';
import { TournamentStandingsScreen } from './TournamentStandingsScreen';

jest.mock('./api/tournamentsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { tournamentId: 'tn1' } }),
}));

const obtenerTablaMock = tournamentsApi.obtenerTabla as jest.Mock;

describe('TournamentStandingsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra la tabla de posiciones ordenada', async () => {
    obtenerTablaMock.mockResolvedValue({
      items: [
        { equipoId: 'eq1', equipoNombre: 'Tigres', partidosJugados: 3, ganados: 2, empatados: 1, perdidos: 0, golesFavor: 6, golesContra: 2, diferencia: 4, puntos: 7 },
        { equipoId: 'eq2', equipoNombre: 'Leones', partidosJugados: 3, ganados: 1, empatados: 0, perdidos: 2, golesFavor: 3, golesContra: 5, diferencia: -2, puntos: 3 },
      ],
    });

    const { getByTestId, getByText } = await renderWithProviders(<TournamentStandingsScreen />);

    await waitFor(() => {
      expect(getByTestId('tabla-equipo-eq1')).toBeTruthy();
      expect(getByTestId('tabla-equipo-eq2')).toBeTruthy();
      expect(getByText('7 pts')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerTablaMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TournamentStandingsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
