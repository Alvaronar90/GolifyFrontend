import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { crearJwtDePrueba, renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from '../courts/api/courtsApi';
import * as locationsApi from '../locations/api/locationsApi';
import * as playersApi from '../players/api/playersApi';
import * as authApi from './api/authApi';
import { RegistroScreen } from './RegistroScreen';

jest.mock('./api/authApi');
jest.mock('../players/api/playersApi');
jest.mock('../locations/api/locationsApi');
jest.mock('../courts/api/courtsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('@react-native-community/datetimepicker', () => {
  // jest.mock() se hoistea por encima de los imports: el factory no puede referenciar el `React`
  // importado arriba, así que necesita su propio require().
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return function MockDateTimePicker(props: { onChange: (evento: unknown, fecha: Date) => void }) {
    React.useEffect(() => {
      props.onChange({ type: 'set' }, new Date(2000, 0, 1));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return null;
  };
});

const registrarMock = authApi.registrar as jest.Mock;
const loginMock = authApi.login as jest.Mock;
const actualizarMiPerfilMock = playersApi.actualizarMiPerfil as jest.Mock;
const enviarSolicitudDuenoMock = courtsApi.enviarSolicitudDueno as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;
const obtenerMunicipiosMock = locationsApi.obtenerMunicipios as jest.Mock;

const DEPARTAMENTOS = [
  { id: 1, codigo: '52', descripcion: 'Nariño' },
  { id: 2, codigo: '11', descripcion: 'Bogotá D.C.' },
];
const MUNICIPIOS_NARINO = [{ id: 10, codigo: '52001', descripcion: 'Pasto' }];
const MUNICIPIOS_BOGOTA = [{ id: 20, codigo: '11001', descripcion: 'Bogotá' }];

// decodeJwt (dentro de setSesion, disparado por login.mutateAsync) necesita un JWT con forma
// válida — un string cualquiera como 'a.b.c' hace que setSesion rechace la promesa de login.
const TOKEN_VALIDO = crearJwtDePrueba({ sub: 'u1', rol: 'JUGADOR_BASICO' });

async function completarFormulario(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('registro-email'), 'nuevo@test.com');
  await fireEvent.changeText(getByTestId('registro-password'), 'password123');
  await fireEvent.changeText(getByTestId('registro-password-confirmacion'), 'password123');
  await fireEvent.press(getByTestId('registro-fecha'));
  await fireEvent.changeText(getByTestId('registro-nombre'), 'Ana');
}

describe('RegistroScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: null, hidratada: true, bienvenidaPendiente: false });
    obtenerDepartamentosMock.mockResolvedValue(DEPARTAMENTOS);
    obtenerMunicipiosMock.mockImplementation((departamentoId: number) =>
      Promise.resolve(departamentoId === 1 ? MUNICIPIOS_NARINO : MUNICIPIOS_BOGOTA),
    );
  });

  it('registro exitoso dispara login automático y guarda nombre/género/ubicación en el perfil', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' });
    loginMock.mockResolvedValue({ accessToken: TOKEN_VALIDO, refreshToken: 'r', expiresInSeconds: 900 });
    actualizarMiPerfilMock.mockResolvedValue({ usuarioId: 'u1' });

    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('genero-femenino'));
    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    await fireEvent.press(getByText('Nariño'));
    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
    await fireEvent.press(getByText('Pasto'));

    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(registrarMock).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'nuevo@test.com', password: 'password123', rol: 'JUGADOR_BASICO' }),
      );
      expect(loginMock).toHaveBeenCalledWith({ email: 'nuevo@test.com', password: 'password123' });
      expect(actualizarMiPerfilMock).toHaveBeenCalledWith({
        nombre: 'Ana',
        generoBase: 'FEMENINO',
        juegaMixto: false,
        departamentoId: 1,
        municipioId: 10,
      });
    });
    expect(useSessionStore.getState().bienvenidaPendiente).toBe(true);
  });

  it('registro exitoso sin género ni ubicación igual completa el perfil solo con el nombre', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' });
    loginMock.mockResolvedValue({ accessToken: TOKEN_VALIDO, refreshToken: 'r', expiresInSeconds: 900 });
    actualizarMiPerfilMock.mockResolvedValue({ usuarioId: 'u1' });

    const { getByTestId } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(actualizarMiPerfilMock).toHaveBeenCalledWith({
        nombre: 'Ana',
        generoBase: null,
        juegaMixto: false,
        departamentoId: null,
        municipioId: null,
      });
    });
  });

  it('selección de género de juego con exclusión mutua entre Masculino y Femenino', async () => {
    const { getByTestId } = await renderWithProviders(<RegistroScreen />);

    await fireEvent.press(getByTestId('genero-masculino'));
    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(true);

    await fireEvent.press(getByTestId('genero-femenino'));
    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(false);
    expect(getByTestId('genero-femenino').props.accessibilityState.checked).toBe(true);
  });

  it('cambiar el departamento reinicia el municipio seleccionado', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Nariño')).toBeTruthy());
    await fireEvent.press(getByText('Nariño'));

    await fireEvent.press(getByTestId('ubicacion-municipio-icono'));
    await waitFor(() => expect(getByText('Pasto')).toBeTruthy());
    await fireEvent.press(getByText('Pasto'));
    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe('Pasto'));

    await fireEvent.press(getByTestId('ubicacion-departamento-icono'));
    await waitFor(() => expect(getByText('Bogotá D.C.')).toBeTruthy());
    await fireEvent.press(getByText('Bogotá D.C.'));

    await waitFor(() => expect(getByTestId('ubicacion-municipio').props.value).toBe(''));
  });

  it('validación de cliente bloquea el envío con datos inválidos sin llamar a la API', async () => {
    const { getByTestId } = await renderWithProviders(<RegistroScreen />);

    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(registrarMock).not.toHaveBeenCalled();
    });
  });

  it('confirmación de contraseña que no coincide bloquea el envío sin llamar a la API', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);

    await fireEvent.changeText(getByTestId('registro-email'), 'nuevo@test.com');
    await fireEvent.changeText(getByTestId('registro-password'), 'password123');
    await fireEvent.changeText(getByTestId('registro-password-confirmacion'), 'otraDistinta123');
    await fireEvent.press(getByTestId('registro-fecha'));
    await fireEvent.changeText(getByTestId('registro-nombre'), 'Ana');
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(getByText('Las contraseñas no coinciden.')).toBeTruthy();
    });
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it('email ya registrado muestra el mensaje específico sin perder los datos escritos', async () => {
    registrarMock.mockRejectedValue(new ApiError(409, 'Email ya registrado'));

    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(getByText('El email nuevo@test.com ya está registrado.')).toBeTruthy();
    });
    expect(getByTestId('registro-email').props.value).toBe('nuevo@test.com');
    expect(getByTestId('registro-nombre').props.value).toBe('Ana');
  });

  it('falla el guardado del perfil tras registro e inicio de sesión exitosos no bloquea el flujo', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' });
    loginMock.mockResolvedValue({ accessToken: TOKEN_VALIDO, refreshToken: 'r', expiresInSeconds: 900 });
    actualizarMiPerfilMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, queryByText } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(actualizarMiPerfilMock).toHaveBeenCalled();
    });
    expect(useSessionStore.getState().bienvenidaPendiente).toBe(true);
    expect(queryByText('No se pudo completar el registro. Revisá tu conexión e intentá de nuevo.')).toBeNull();
  });

  it('registro exitoso como dueño de cancha envía la solicitud de aprobación', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'DUENO_CANCHA', estado: 'ACTIVA' });
    loginMock.mockResolvedValue({ accessToken: TOKEN_VALIDO, refreshToken: 'r', expiresInSeconds: 900 });
    actualizarMiPerfilMock.mockResolvedValue({ usuarioId: 'u1' });
    enviarSolicitudDuenoMock.mockResolvedValue({ estado: 'PENDIENTE', creadoEn: '2026-01-01T00:00:00Z' });

    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByText('Dueño de cancha'));
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(enviarSolicitudDuenoMock).toHaveBeenCalled();
    });
  });

  it('un fallo al enviar la solicitud de dueño no bloquea el registro ya completado', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'DUENO_CANCHA', estado: 'ACTIVA' });
    loginMock.mockResolvedValue({ accessToken: TOKEN_VALIDO, refreshToken: 'r', expiresInSeconds: 900 });
    actualizarMiPerfilMock.mockResolvedValue({ usuarioId: 'u1' });
    enviarSolicitudDuenoMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByText('Dueño de cancha'));
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(enviarSolicitudDuenoMock).toHaveBeenCalled();
    });
    expect(useSessionStore.getState().bienvenidaPendiente).toBe(true);
  });

  it('si el login falla tras un registro exitoso, no deja una bienvenida pendiente', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' });
    loginMock.mockRejectedValue(new Error('network down'));

    const { getByTestId } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalled();
    });
    expect(useSessionStore.getState().bienvenidaPendiente).toBe(false);
    expect(actualizarMiPerfilMock).not.toHaveBeenCalled();
  });
});
