import { waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtDetailScreen } from './CourtDetailScreen';

jest.mock('./api/courtsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { canchaId: 'c1' } }),
}));

const obtenerCanchaMock = courtsApi.obtenerCancha as jest.Mock;

const CANCHA_BASE = {
  id: 'c1',
  nombre: 'Cancha El Bosque',
  descripcion: 'Cancha techada',
  direccion: 'Calle 1',
  departamentoId: 81,
  departamentoNombre: 'Nariño',
  municipioId: 2874,
  municipioNombre: 'Pasto',
  estado: 'ACTIVA',
  horarioAtencion: [],
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Ana',
  duenoFotoUrl: null,
};

describe('CourtDetailScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra los datos de la cancha y el dueño con perfil completado', async () => {
    obtenerCanchaMock.mockResolvedValue(CANCHA_BASE);

    const { getByText } = await renderWithProviders(<CourtDetailScreen />);

    await waitFor(() => {
      expect(getByText('Cancha El Bosque')).toBeTruthy();
      expect(getByText('Pasto, Nariño')).toBeTruthy();
      expect(getByText('Ana')).toBeTruthy();
    });
  });

  it('dueño sin perfil completado muestra un nombre por defecto', async () => {
    obtenerCanchaMock.mockResolvedValue({ ...CANCHA_BASE, duenoNombre: null, duenoFotoUrl: null });

    const { getByText } = await renderWithProviders(<CourtDetailScreen />);

    await waitFor(() => {
      expect(getByText('Dueño de la cancha')).toBeTruthy();
    });
  });

  it('muestra el horario de atención cuando está definido', async () => {
    obtenerCanchaMock.mockResolvedValue({
      ...CANCHA_BASE,
      horarioAtencion: [{ diaSemana: 'LUNES', horaInicio: '08:00', horaFin: '22:00' }],
    });

    const { getByTestId, getByText } = await renderWithProviders(<CourtDetailScreen />);

    await waitFor(() => {
      expect(getByTestId('cancha-horario')).toBeTruthy();
      expect(getByText('Lunes: 08:00 - 22:00')).toBeTruthy();
    });
  });

  it('cancha inexistente (404) muestra "no disponible"', async () => {
    obtenerCanchaMock.mockRejectedValue(new ApiError(404, 'No encontrada'));

    const { getByText } = await renderWithProviders(<CourtDetailScreen />);

    await waitFor(() => {
      expect(getByText('Esta cancha no está disponible.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerCanchaMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<CourtDetailScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
