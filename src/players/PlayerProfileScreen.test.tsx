import { waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as playersApi from './api/playersApi';
import { PlayerProfileScreen } from './PlayerProfileScreen';

jest.mock('./api/playersApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { usuarioId: 'u2' } }),
}));

const obtenerPerfilMock = playersApi.obtenerPerfil as jest.Mock;

const PERFIL_AJENO = {
  usuarioId: 'u2',
  nombre: 'Luis',
  ciudad: 'Cali',
  departamento: 'Valle del Cauca',
  nivelPreferido: 'AVANZADO',
  fotoUrl: null,
  edad: 25,
};

describe('PlayerProfileScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra los datos del jugador cuando el perfil está completo', async () => {
    obtenerPerfilMock.mockResolvedValue(PERFIL_AJENO);

    const { getByText } = await renderWithProviders(<PlayerProfileScreen />);

    await waitFor(() => {
      expect(getByText('Luis')).toBeTruthy();
      expect(getByText('Cali, Valle del Cauca')).toBeTruthy();
    });
  });

  it('muestra el estado vacío cuando el jugador nunca completó su perfil', async () => {
    obtenerPerfilMock.mockResolvedValue({ ...PERFIL_AJENO, nombre: null, ciudad: null, departamento: null, nivelPreferido: null });

    const { getByText } = await renderWithProviders(<PlayerProfileScreen />);

    await waitFor(() => {
      expect(getByText('Jugador sin perfil completado')).toBeTruthy();
    });
  });

  it('usuario inexistente (404) muestra "jugador no encontrado"', async () => {
    obtenerPerfilMock.mockRejectedValue(new ApiError(404, 'No encontrado'));

    const { getByText } = await renderWithProviders(<PlayerProfileScreen />);

    await waitFor(() => {
      expect(getByText('Jugador no encontrado.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerPerfilMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<PlayerProfileScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
