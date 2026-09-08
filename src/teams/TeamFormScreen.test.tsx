import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as teamsApi from './api/teamsApi';
import { TeamFormScreen } from './TeamFormScreen';

jest.mock('./api/teamsApi');

const mockUseRoute = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), replace: mockReplace }),
  useRoute: () => mockUseRoute(),
}));

const crearEquipoMock = teamsApi.crearEquipo as jest.Mock;
const editarEquipoMock = teamsApi.editarEquipo as jest.Mock;
const obtenerEquipoMock = teamsApi.obtenerEquipo as jest.Mock;

const EQUIPO_EXISTENTE = {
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

describe('TeamFormScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('creación exitosa llama a POST /teams con los datos ingresados', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockResolvedValue(EQUIPO_EXISTENTE);

    const { getByTestId } = await renderWithProviders(<TeamFormScreen />);

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(crearEquipoMock).toHaveBeenCalledWith({
        nombre: 'Los Tigres',
        descripcion: undefined,
        ciudad: 'Pasto',
        departamento: 'Nariño',
        categoria: 'RECREATIVO',
      });
      expect(mockReplace).toHaveBeenCalledWith('TeamDetail', { teamId: 't1' });
    });
  });

  it('permite elegir una categoría distinta a la de por defecto', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockResolvedValue(EQUIPO_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByText('Competitivo'));
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(crearEquipoMock).toHaveBeenCalledWith({
        nombre: 'Los Tigres',
        descripcion: undefined,
        ciudad: 'Pasto',
        departamento: 'Nariño',
        categoria: 'COMPETITIVO',
      });
    });
  });

  it('validación sin nombre bloquea el envío', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);

    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(getByText('El nombre es obligatorio.')).toBeTruthy();
    });
    expect(crearEquipoMock).not.toHaveBeenCalled();
  });

  it('edición precarga los datos existentes', async () => {
    mockUseRoute.mockReturnValue({ params: { teamId: 't1' } });
    obtenerEquipoMock.mockResolvedValue({ equipo: EQUIPO_EXISTENTE, miembros: [] });

    const { getByTestId } = await renderWithProviders(<TeamFormScreen />);

    await waitFor(() => {
      expect(getByTestId('equipo-form-nombre').props.value).toBe('Los Tigres');
    });
  });

  it('editar un equipo existente llama a PUT /teams/{id} con los datos actualizados', async () => {
    mockUseRoute.mockReturnValue({ params: { teamId: 't1' } });
    obtenerEquipoMock.mockResolvedValue({ equipo: EQUIPO_EXISTENTE, miembros: [] });
    editarEquipoMock.mockResolvedValue({ ...EQUIPO_EXISTENTE, nombre: 'Los Leones' });

    const { getByTestId } = await renderWithProviders(<TeamFormScreen />);
    await waitFor(() => expect(getByTestId('equipo-form-nombre').props.value).toBe('Los Tigres'));

    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Leones');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(editarEquipoMock).toHaveBeenCalledWith('t1', {
        nombre: 'Los Leones',
        descripcion: undefined,
        ciudad: 'Pasto',
        departamento: 'Nariño',
        categoria: 'RECREATIVO',
      });
    });
  });

  it('403 muestra un mensaje explicando que se necesita Premium', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockRejectedValue(new ApiError(403, 'Sin permiso'));

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(getByText('Necesitás Premium para crear o editar equipos.')).toBeTruthy();
    });
  });

  it('error de red muestra un mensaje genérico', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEquipoMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<TeamFormScreen />);
    await fireEvent.changeText(getByTestId('equipo-form-nombre'), 'Los Tigres');
    await fireEvent.press(getByTestId('equipo-form-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar el equipo. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
  });
});
