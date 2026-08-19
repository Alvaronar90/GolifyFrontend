import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtFormScreen } from './CourtFormScreen';

jest.mock('./api/courtsApi');

const mockUseRoute = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useRoute: () => mockUseRoute(),
}));

const registrarCanchaMock = courtsApi.registrarCancha as jest.Mock;
const editarCanchaMock = courtsApi.editarCancha as jest.Mock;
const obtenerCanchaMock = courtsApi.obtenerCancha as jest.Mock;

const CANCHA_EXISTENTE = {
  id: 'c1',
  nombre: 'Cancha El Bosque',
  descripcion: null,
  direccion: 'Calle 1',
  ciudad: 'Pasto',
  departamento: 'Nariño',
  estado: 'ACTIVA',
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Dueño',
  duenoFotoUrl: null,
};

describe('CourtFormScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('registro exitoso llama a POST /courts con los datos ingresados', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    registrarCanchaMock.mockResolvedValue(CANCHA_EXISTENTE);

    const { getByTestId } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(registrarCanchaMock).toHaveBeenCalledWith({
        nombre: 'Cancha Nueva',
        descripcion: undefined,
        direccion: 'Calle 2',
        ciudad: 'Pasto',
        departamento: 'Nariño',
      });
    });
  });

  it('intentar guardar sin nombre ni dirección no llama al backend', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(getByText('El nombre es obligatorio.')).toBeTruthy();
      expect(getByText('La dirección es obligatoria.')).toBeTruthy();
    });
    expect(registrarCanchaMock).not.toHaveBeenCalled();
  });

  it('edición precarga los datos existentes', async () => {
    mockUseRoute.mockReturnValue({ params: { canchaId: 'c1' } });
    obtenerCanchaMock.mockResolvedValue(CANCHA_EXISTENTE);

    const { getByTestId } = await renderWithProviders(<CourtFormScreen />);

    await waitFor(() => {
      expect(getByTestId('cancha-form-nombre').props.value).toBe('Cancha El Bosque');
      expect(getByTestId('cancha-form-direccion').props.value).toBe('Calle 1');
    });
  });

  it('editar una cancha existente llama a PUT /courts/{id} con los datos actualizados', async () => {
    mockUseRoute.mockReturnValue({ params: { canchaId: 'c1' } });
    obtenerCanchaMock.mockResolvedValue(CANCHA_EXISTENTE);
    editarCanchaMock.mockResolvedValue({ ...CANCHA_EXISTENTE, direccion: 'Calle 2' });

    const { getByTestId } = await renderWithProviders(<CourtFormScreen />);
    await waitFor(() => expect(getByTestId('cancha-form-nombre').props.value).toBe('Cancha El Bosque'));

    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(editarCanchaMock).toHaveBeenCalledWith('c1', {
        nombre: 'Cancha El Bosque',
        descripcion: undefined,
        direccion: 'Calle 2',
        ciudad: 'Pasto',
        departamento: 'Nariño',
      });
    });
  });

  it('error de red al guardar muestra un mensaje y conserva lo ya tipeado', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    registrarCanchaMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar la cancha. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('cancha-form-nombre').props.value).toBe('Cancha Nueva');
  });
});
