import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as locationsApi from '../locations/api/locationsApi';
import * as courtsApi from './api/courtsApi';
import { CourtFormScreen } from './CourtFormScreen';

jest.mock('./api/courtsApi');
jest.mock('../locations/api/locationsApi');

const mockUseRoute = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useRoute: () => mockUseRoute(),
}));

const registrarCanchaMock = courtsApi.registrarCancha as jest.Mock;
const editarCanchaMock = courtsApi.editarCancha as jest.Mock;
const obtenerCanchaMock = courtsApi.obtenerCancha as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;

const DEPARTAMENTOS = [{ id: 81, codigo: '52', descripcion: 'Nariño' }];
const MUNICIPIOS_NARINO = [{ id: 2874, codigo: '52001', descripcion: 'Pasto' }];

const CANCHA_EXISTENTE = {
  id: 'c1',
  nombre: 'Cancha El Bosque',
  descripcion: null,
  direccion: 'Calle 1',
  departamentoId: 81,
  departamentoNombre: 'Nariño',
  municipioId: 2874,
  municipioNombre: 'Pasto',
  estado: 'ACTIVA',
  horarioAtencion: [],
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Dueño',
  duenoFotoUrl: null,
};

async function seleccionarUbicacion(getByTestId: (id: string) => any, getByText: (text: string) => any) {
  await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
  await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
  await fireEvent.press(getByText('Nariño'));
  await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
  await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
  await fireEvent.press(getByText('Pasto'));
}

describe('CourtFormScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockResolvedValue(MUNICIPIOS_NARINO);
  });

  it('registro exitoso llama a POST /courts con los datos ingresados', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    registrarCanchaMock.mockResolvedValue(CANCHA_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await seleccionarUbicacion(getByTestId, getByText);
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(registrarCanchaMock).toHaveBeenCalledWith({
        nombre: 'Cancha Nueva',
        descripcion: undefined,
        direccion: 'Calle 2',
        departamentoId: 81,
        municipioId: 2874,
        horarioAtencion: [],
      });
    });
  });

  it('registro exitoso muestra el mensaje de cancha pendiente de activación', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    registrarCanchaMock.mockResolvedValue(CANCHA_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await seleccionarUbicacion(getByTestId, getByText);
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(getByText('Tu cancha fue creada y quedó pendiente de activación. Solicitá la activación desde el panel de tus canchas.')).toBeTruthy();
    });
  });

  it('define un horario de atención y lo envía en el registro', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    registrarCanchaMock.mockResolvedValue(CANCHA_EXISTENTE);

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await seleccionarUbicacion(getByTestId, getByText);

    await fireEvent.press(getByTestId('horario-dia-LUNES'));
    await fireEvent.changeText(getByTestId('horario-inicio-LUNES'), '08:00');
    await fireEvent.changeText(getByTestId('horario-fin-LUNES'), '22:00');
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(registrarCanchaMock).toHaveBeenCalledWith({
        nombre: 'Cancha Nueva',
        descripcion: undefined,
        direccion: 'Calle 2',
        departamentoId: 81,
        municipioId: 2874,
        horarioAtencion: [{ diaSemana: 'LUNES', horaInicio: '08:00', horaFin: '22:00' }],
      });
    });
  });

  it('un rango horario inválido no llama al backend', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await seleccionarUbicacion(getByTestId, getByText);

    await fireEvent.press(getByTestId('horario-dia-LUNES'));
    await fireEvent.changeText(getByTestId('horario-inicio-LUNES'), '22:00');
    await fireEvent.changeText(getByTestId('horario-fin-LUNES'), '08:00');
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(getByText('Revisá los horarios: la hora de inicio debe ser anterior a la de fin.')).toBeTruthy();
    });
    expect(registrarCanchaMock).not.toHaveBeenCalled();
  });

  it('intentar guardar sin nombre, dirección ni ubicación no llama al backend', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(getByText('El nombre es obligatorio.')).toBeTruthy();
      expect(getByText('La dirección es obligatoria.')).toBeTruthy();
      expect(getByText('Seleccioná departamento y municipio.')).toBeTruthy();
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
      expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto');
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
        departamentoId: 81,
        municipioId: 2874,
        horarioAtencion: [],
      });
    });
  });

  it('error de red al guardar muestra un mensaje y conserva lo ya tipeado', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    registrarCanchaMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<CourtFormScreen />);

    await fireEvent.changeText(getByTestId('cancha-form-nombre'), 'Cancha Nueva');
    await fireEvent.changeText(getByTestId('cancha-form-direccion'), 'Calle 2');
    await seleccionarUbicacion(getByTestId, getByText);
    await fireEvent.press(getByTestId('cancha-form-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar la cancha. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('cancha-form-nombre').props.value).toBe('Cancha Nueva');
  });
});
