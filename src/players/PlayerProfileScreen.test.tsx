import { waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as attendanceApi from '../attendance/api/attendanceApi';
import * as playersApi from './api/playersApi';
import { PlayerProfileScreen } from './PlayerProfileScreen';

jest.mock('./api/playersApi');
jest.mock('../attendance/api/attendanceApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { usuarioId: 'u2' } }),
}));

const obtenerPerfilMock = playersApi.obtenerPerfil as jest.Mock;
const obtenerCalificacionAsistenciaMock = attendanceApi.obtenerCalificacionAsistencia as jest.Mock;

const PERFIL_AJENO = {
  usuarioId: 'u2',
  nombre: 'Luis',
  generoBase: 'MASCULINO',
  juegaMixto: false,
  departamentoId: 4,
  departamentoNombre: 'Valle del Cauca',
  municipioId: 40,
  municipioNombre: 'Cali',
  nivelPreferido: 'AVANZADO',
  fotoUrl: null,
  edad: 25,
};

describe('PlayerProfileScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerCalificacionAsistenciaMock.mockResolvedValue({ usuarioId: 'u2', totalConvocatorias: 0, totalAsistencias: 0, totalDiscrepancias: 0, porcentajeAsistencia: 0 });
  });

  it('muestra los datos del jugador cuando el perfil está completo', async () => {
    obtenerPerfilMock.mockResolvedValue(PERFIL_AJENO);

    const { getByText } = await renderWithProviders(<PlayerProfileScreen />);

    await waitFor(() => {
      expect(getByText('Luis')).toBeTruthy();
      expect(getByText('Cali, Valle del Cauca')).toBeTruthy();
      expect(getByText('Masculino')).toBeTruthy();
    });
  });

  it('muestra el estado vacío cuando el jugador nunca completó su perfil', async () => {
    obtenerPerfilMock.mockResolvedValue({
      ...PERFIL_AJENO,
      nombre: null,
      generoBase: null,
      juegaMixto: false,
      departamentoId: null,
      departamentoNombre: null,
      municipioId: null,
      municipioNombre: null,
      nivelPreferido: null,
    });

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

  describe('calificación de asistencia', () => {
    it('jugador con historial muestra el porcentaje y los contadores', async () => {
      obtenerPerfilMock.mockResolvedValue(PERFIL_AJENO);
      obtenerCalificacionAsistenciaMock.mockResolvedValue({ usuarioId: 'u2', totalConvocatorias: 12, totalAsistencias: 10, totalDiscrepancias: 1, porcentajeAsistencia: 87.5 });

      const { getByTestId } = await renderWithProviders(<PlayerProfileScreen />);

      await waitFor(() => {
        expect(getByTestId('asistencia-jugador-porcentaje').props.children).toEqual([87.5, '% de asistencia']);
      });
    });

    it('jugador sin historial muestra 0% en vez de un error', async () => {
      obtenerPerfilMock.mockResolvedValue(PERFIL_AJENO);
      obtenerCalificacionAsistenciaMock.mockResolvedValue({ usuarioId: 'u2', totalConvocatorias: 0, totalAsistencias: 0, totalDiscrepancias: 0, porcentajeAsistencia: 0 });

      const { getByTestId, queryByTestId } = await renderWithProviders(<PlayerProfileScreen />);

      await waitFor(() => {
        expect(getByTestId('asistencia-jugador-porcentaje').props.children).toEqual([0, '% de asistencia']);
      });
      expect(queryByTestId('asistencia-jugador-error')).toBeNull();
    });

    it('un error de red en la asistencia no bloquea el resto del perfil', async () => {
      obtenerPerfilMock.mockResolvedValue(PERFIL_AJENO);
      obtenerCalificacionAsistenciaMock.mockRejectedValue(new Error('network down'));

      const { getByText, getByTestId } = await renderWithProviders(<PlayerProfileScreen />);

      await waitFor(() => {
        expect(getByText('Luis')).toBeTruthy();
        expect(getByTestId('asistencia-jugador-error')).toBeTruthy();
      });
    });
  });
});
