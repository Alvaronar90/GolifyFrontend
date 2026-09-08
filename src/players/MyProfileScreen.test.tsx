import { fireEvent, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as adminApi from '../admin/api/adminApi';
import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from './api/playersApi';
import { MyProfileScreen } from './MyProfileScreen';

jest.mock('./api/playersApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../admin/api/adminApi');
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
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;
const obtenerResumenJugadoresMock = adminApi.obtenerResumenJugadores as jest.Mock;
const obtenerResumenCanchasMock = adminApi.obtenerResumenCanchas as jest.Mock;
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

const DEPARTAMENTOS = [{ id: 4, codigo: '76', descripcion: 'Valle del Cauca' }];
const MUNICIPIOS = [{ id: 40, codigo: '76001', descripcion: 'Cali' }];

const PERFIL_VACIO = {
  usuarioId: 'u1',
  nombre: null,
  generoBase: null,
  juegaMixto: false,
  departamentoId: null,
  departamentoNombre: null,
  municipioId: null,
  municipioNombre: null,
  nivelPreferido: null,
  fotoUrl: null,
  edad: 30,
};

const PERFIL_COMPLETO = {
  usuarioId: 'u1',
  nombre: 'Ana',
  generoBase: 'FEMENINO',
  juegaMixto: true,
  departamentoId: 4,
  departamentoNombre: 'Valle del Cauca',
  municipioId: 40,
  municipioNombre: 'Cali',
  nivelPreferido: 'INTERMEDIO',
  fotoUrl: null,
  edad: 30,
};

describe('MyProfileScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_DE_PRUEBA, hidratada: true, bienvenidaPendiente: false });
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockResolvedValue(MUNICIPIOS);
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
        generoBase: null,
        juegaMixto: false,
        departamentoId: null,
        municipioId: null,
        nivelPreferido: undefined,
      });
    });
  });

  it('editar la ubicación de un perfil ya completado envía el nuevo departamento/municipio', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);
    actualizarMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);
    obtenerDepartamentosMock.mockResolvedValue([...DEPARTAMENTOS, { id: 1, codigo: '52', descripcion: 'Nariño' }]);
    obtenerMunicipiosMock.mockImplementation((departamentoId: number) =>
      Promise.resolve(departamentoId === 1 ? [{ id: 10, codigo: '52001', descripcion: 'Pasto' }] : MUNICIPIOS),
    );

    const { getByTestId, getByText } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-nombre').props.value).toBe('Ana'));

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    await fireEvent.press(getByText('Nariño'));

    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
    await fireEvent.press(getByText('Pasto'));

    await fireEvent.press(getByTestId('perfil-guardar'));

    await waitFor(() => {
      expect(actualizarMiPerfilMock).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Ana', departamentoId: 1, municipioId: 10 }),
      );
    });
  });

  it('editar el género de juego de un perfil ya completado desmarca la categoría anterior', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);
    actualizarMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('genero-femenino').props.accessibilityState.checked).toBe(true));

    await fireEvent.press(getByTestId('genero-masculino'));
    await fireEvent.press(getByTestId('perfil-guardar'));

    await waitFor(() => {
      expect(actualizarMiPerfilMock).toHaveBeenCalledWith(
        expect.objectContaining({ generoBase: 'MASCULINO', juegaMixto: true }),
      );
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

    await fireEvent.changeText(getByTestId('perfil-nombre'), 'Ana Actualizada');
    await fireEvent.press(getByTestId('perfil-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar el perfil. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('perfil-nombre').props.value).toBe('Ana Actualizada');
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

  it('si el perfil llega vacío y luego se completa en segundo plano (registro combinado), el formulario se actualiza con los datos nuevos', async () => {
    // Reproduce la carrera de integrate-registration-player-onboarding: MyProfileScreen ya montó
    // y ejecutó su primer GET /players/me (todavía vacío) cuando el tercer paso del registro
    // (PUT /players/me, en RegistroScreen) recién termina e invalida ['players','me'].
    obtenerMiPerfilMock.mockResolvedValueOnce(PERFIL_VACIO).mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId, queryClient } = await renderWithProviders(<MyProfileScreen />);
    await waitFor(() => expect(getByTestId('perfil-nombre').props.value).toBe(''));

    await queryClient.invalidateQueries({ queryKey: ['players', 'me'] });

    await waitFor(() => expect(getByTestId('perfil-nombre').props.value).toBe('Ana'));
    expect(getByTestId('genero-femenino').props.accessibilityState.checked).toBe(true);
  });

  it('el botón "Administrar suscripciones" aparece con rol ADMIN', async () => {
    useSessionStore.setState({ sesion: { ...SESION_DE_PRUEBA, rol: 'ADMIN' }, hidratada: true, bienvenidaPendiente: false });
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

  it('los botones de administración de canchas aparecen con rol ADMIN', async () => {
    useSessionStore.setState({ sesion: { ...SESION_DE_PRUEBA, rol: 'ADMIN' }, hidratada: true, bienvenidaPendiente: false });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => {
      expect(getByTestId('perfil-admin-solicitudes-activacion')).toBeTruthy();
      expect(getByTestId('perfil-admin-buscar-canchas')).toBeTruthy();
    });
  });

  it('los botones de administración de canchas no aparecen para roles distintos de ADMIN', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId, queryByTestId } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => expect(getByTestId('perfil-mi-plan')).toBeTruthy());
    expect(queryByTestId('perfil-admin-solicitudes-activacion')).toBeNull();
    expect(queryByTestId('perfil-admin-buscar-canchas')).toBeNull();
  });

  it('con rol ADMIN se muestran los resúmenes de jugadores/canchas y los botones de listados', async () => {
    useSessionStore.setState({ sesion: { ...SESION_DE_PRUEBA, rol: 'ADMIN' }, hidratada: true, bienvenidaPendiente: false });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);
    obtenerResumenJugadoresMock.mockResolvedValue({ total: 5, basicos: 3, premium: 2 });
    obtenerResumenCanchasMock.mockResolvedValue({ total: 6, activas: 4, inactivas: 2 });

    const { getByTestId, getByText } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => {
      expect(getByText('Total: 5')).toBeTruthy();
      expect(getByText('Básicos: 3')).toBeTruthy();
      expect(getByText('Premium: 2')).toBeTruthy();
      expect(getByText('Total: 6')).toBeTruthy();
      expect(getByText('Activas: 4')).toBeTruthy();
      expect(getByText('Inactivas: 2')).toBeTruthy();
    });
    expect(getByTestId('perfil-admin-listado-equipos')).toBeTruthy();
    expect(getByTestId('perfil-admin-listado-encuentros')).toBeTruthy();
    expect(getByTestId('perfil-admin-listado-torneos')).toBeTruthy();
  });

  it('el resumen de administración no aparece para roles distintos de ADMIN ni llama a la API', async () => {
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId, queryByTestId } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => expect(getByTestId('perfil-mi-plan')).toBeTruthy());
    expect(queryByTestId('perfil-admin-resumenes')).toBeNull();
    expect(obtenerResumenJugadoresMock).not.toHaveBeenCalled();
    expect(obtenerResumenCanchasMock).not.toHaveBeenCalled();
  });

  it('si falla la carga de un resumen se muestra un estado de error con reintento, sin bloquear el otro panel', async () => {
    useSessionStore.setState({ sesion: { ...SESION_DE_PRUEBA, rol: 'ADMIN' }, hidratada: true, bienvenidaPendiente: false });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);
    obtenerResumenJugadoresMock.mockResolvedValue({ total: 5, basicos: 3, premium: 2 });
    obtenerResumenCanchasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => {
      expect(getByText('Total: 5')).toBeTruthy();
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
    });
  });

  it('un dueño de cancha no ve nivel preferido, "Mis invitaciones" ni "Mi plan"', async () => {
    useSessionStore.setState({ sesion: { ...SESION_DE_PRUEBA, rol: 'DUENO_CANCHA' }, hidratada: true, bienvenidaPendiente: false });
    obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

    const { getByTestId, queryByTestId, queryByText } = await renderWithProviders(<MyProfileScreen />);

    await waitFor(() => expect(getByTestId('perfil-nombre')).toBeTruthy());
    expect(queryByText('Principiante')).toBeNull();
    expect(queryByTestId('perfil-mis-invitaciones')).toBeNull();
    expect(queryByTestId('perfil-mi-plan')).toBeNull();
    expect(getByTestId('perfil-cambiar-password')).toBeTruthy();
  });

  describe('modal de bienvenida', () => {
    it('con bienvenidaPendiente=true muestra el modal una vez y limpia el flag', async () => {
      useSessionStore.setState({ sesion: SESION_DE_PRUEBA, hidratada: true, bienvenidaPendiente: true });
      obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

      const { getByTestId, getByText } = await renderWithProviders(<MyProfileScreen />);

      await waitFor(() => {
        expect(getByText('¡Bienvenido a Golify!')).toBeTruthy();
      });
      expect(useSessionStore.getState().bienvenidaPendiente).toBe(false);

      await fireEvent.press(getByTestId('modal-bienvenida-cerrar'));
      await waitFor(() => {
        expect(useSessionStore.getState().bienvenidaPendiente).toBe(false);
      });
    });

    it('sin bienvenidaPendiente no muestra el modal (sesión restaurada o login manual)', async () => {
      obtenerMiPerfilMock.mockResolvedValue(PERFIL_COMPLETO);

      const { queryByText } = await renderWithProviders(<MyProfileScreen />);

      await waitFor(() => {
        expect(queryByText('¡Bienvenido a Golify!')).toBeNull();
      });
    });
  });
});
