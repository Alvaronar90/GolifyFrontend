import { fireEvent, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as playersApi from './api/playersApi';
import { MyProfileScreen } from './MyProfileScreen';

jest.mock('./api/playersApi');
jest.mock('../identity/hooks/useLogout', () => ({
  useLogout: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  MediaTypeOptions: { Images: 'Images' },
}));

const obtenerMiPerfilMock = playersApi.obtenerMiPerfil as jest.Mock;
const actualizarMiPerfilMock = playersApi.actualizarMiPerfil as jest.Mock;
const subirFotoPerfilMock = playersApi.subirFotoPerfil as jest.Mock;
const requestPermisoMock = ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock;
const launchGaleriaMock = ImagePicker.launchImageLibraryAsync as jest.Mock;

const IMAGEN_SELECCIONADA = {
  canceled: false,
  assets: [{ uri: 'file://foto.jpg', fileName: 'foto.jpg', mimeType: 'image/jpeg' }],
};

const SESION_DE_PRUEBA = {
  accessToken: 'a.b.c',
  refreshToken: 'r',
  usuarioId: 'u1',
  rol: 'JUGADOR_BASICO' as const,
  email: 'jugador@test.com',
  estado: 'ACTIVA',
};

const PERFIL_VACIO = {
  usuarioId: 'u1',
  nombre: null,
  ciudad: null,
  departamento: null,
  nivelPreferido: null,
  fotoUrl: null,
  edad: 30,
};

const PERFIL_COMPLETO = {
  usuarioId: 'u1',
  nombre: 'Ana',
  ciudad: 'Bogotá',
  departamento: 'Cundinamarca',
  nivelPreferido: 'INTERMEDIO',
  fotoUrl: null,
  edad: 30,
};

describe('MyProfileScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_DE_PRUEBA, hidratada: true });
  });

  it('perfil sin completar muestra el estado "completa tu perfil" y la foto deshabilitada', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_VACIO);

    const { getByTestId } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => {
      expect(getByTestId('perfil-incompleto')).toBeTruthy();
    });
    expect(getByTestId('perfil-cambiar-foto').props.accessibilityState.disabled).toBe(true);
  });

  it('guardar el perfil por primera vez llama a PUT /players/me con los datos ingresados', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_VACIO);
    actualizarMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-incompleto')).toBeTruthy());

    await fireEvent.changeText(getByTestId('perfil-nombre'), 'Ana');
    await fireEvent.press(getByTestId('perfil-guardar'));

    await waitFor(() => {
      expect(actualizarMiPerfilMock).toHaveBeenCalledWith({
        nombre: 'Ana',
        ciudad: undefined,
        departamento: undefined,
        nivelPreferido: undefined,
      });
    });
  });

  it('intentar guardar sin nombre no llama al backend y muestra el error de validación', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_VACIO);

    const { getByTestId, getByText } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-incompleto')).toBeTruthy());

    await fireEvent.press(getByTestId('perfil-guardar'));

    await waitFor(() => {
      expect(getByText('El nombre es obligatorio.')).toBeTruthy();
    });
    expect(actualizarMiPerfilMock).not.toHaveBeenCalled();
  });

  it('error de red al guardar muestra un mensaje y conserva lo ya tipeado', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);
    actualizarMiPerfilMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-nombre').props.value).toBe('Ana'));

    await fireEvent.changeText(getByTestId('perfil-ciudad'), 'Medellín');
    await fireEvent.press(getByTestId('perfil-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar el perfil. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('perfil-ciudad').props.value).toBe('Medellín');
  });

  it('subir una foto exitosa actualiza la foto mostrada', async () => {
    obtenerMiPerfilMock
      .mockResolvedValueOnce(PERFIL_COMPLETO)
      .mockResolvedValue({ ...PERFIL_COMPLETO, fotoUrl: 'https://cdn.test/foto.jpg' });
    requestPermisoMock.mockResolvedValue({ granted: true });
    launchGaleriaMock.mockResolvedValue(IMAGEN_SELECCIONADA);
    subirFotoPerfilMock.mockResolvedValue({ ...PERFIL_COMPLETO, fotoUrl: 'https://cdn.test/foto.jpg' });

    const { getByTestId } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-cambiar-foto').props.accessibilityState.disabled).toBe(false));

    await fireEvent.press(getByTestId('perfil-cambiar-foto'));

    await waitFor(() => {
      expect(subirFotoPerfilMock).toHaveBeenCalledWith({ uri: 'file://foto.jpg', nombre: 'foto.jpg', tipo: 'image/jpeg' });
    });
    await waitFor(() => {
      expect(getByTestId('perfil-foto').props.source).toEqual({ uri: 'https://cdn.test/foto.jpg' });
    });
  });

  it('foto con formato no soportado (400) muestra error y conserva la foto anterior', async () => {
    obtenerMiPerfilMock.mockResolvedValue({ ...PERFIL_COMPLETO, fotoUrl: 'https://cdn.test/anterior.jpg' });
    requestPermisoMock.mockResolvedValue({ granted: true });
    launchGaleriaMock.mockResolvedValue(IMAGEN_SELECCIONADA);
    subirFotoPerfilMock.mockRejectedValue(new ApiError(400, 'Formato no soportado'));

    const { getByTestId, getByText } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-cambiar-foto').props.accessibilityState.disabled).toBe(false));

    await fireEvent.press(getByTestId('perfil-cambiar-foto'));

    await waitFor(() => {
      expect(getByText('El archivo no es una imagen soportada o supera el tamaño máximo permitido.')).toBeTruthy();
    });
    expect(getByTestId('perfil-foto').props.source).toEqual({ uri: 'https://cdn.test/anterior.jpg' });
  });

  it('el botón "Administrar suscripciones" aparece con rol ADMIN', async () => {
    useSessionStore.setState({ sesion: { ...SESION_DE_PRUEBA, rol: 'ADMIN' }, hidratada: true });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => {
      expect(getByTestId('perfil-admin-suscripciones')).toBeTruthy();
    });
  });

  it('el botón "Administrar suscripciones" no aparece para roles distintos de ADMIN', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId, queryByTestId } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => expect(getByTestId('perfil-mi-plan')).toBeTruthy());
    expect(queryByTestId('perfil-admin-suscripciones')).toBeNull();
  });
});
