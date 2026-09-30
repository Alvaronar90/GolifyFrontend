import { fireEvent, waitFor, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightColors } from '../shared/theme/colors';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtAvailabilityScreen } from './CourtAvailabilityScreen';

jest.mock('./api/courtsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { canchaId: 'c1' } }),
}));

const aplicarConfiguracionBaseDisponibilidadMock = courtsApi.aplicarConfiguracionBaseDisponibilidad as jest.Mock;
const obtenerCalendarioDisponibilidadMock = courtsApi.obtenerCalendarioDisponibilidad as jest.Mock;
const obtenerDetalleDiaDisponibilidadMock = courtsApi.obtenerDetalleDiaDisponibilidad as jest.Mock;
const editarEstadoDiaDisponibilidadMock = courtsApi.editarEstadoDiaDisponibilidad as jest.Mock;
const editarFranjaDisponibilidadMock = courtsApi.editarFranjaDisponibilidad as jest.Mock;

const ANIO_ACTUAL = new Date().getFullYear();
const MES_ACTUAL = new Date().getMonth() + 1;
const FECHA_1 = `${ANIO_ACTUAL}-${String(MES_ACTUAL).padStart(2, '0')}-01`;

function calendarioVacio() {
  return { items: [] };
}

describe('CourtAvailabilityScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerCalendarioDisponibilidadMock.mockResolvedValue(calendarioVacio());
  });

  it('aplicar una configuración base actualiza el calendario', async () => {
    aplicarConfiguracionBaseDisponibilidadMock.mockResolvedValue({ fechasCreadas: 30, fechasYaExistentes: 0 });
    obtenerCalendarioDisponibilidadMock
      .mockResolvedValueOnce(calendarioVacio())
      .mockResolvedValue({ items: [{ fecha: FECHA_1, estadoDia: 'DISPONIBLE' }] });

    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);
    await waitFor(() => expect(getByTestId('disponibilidad-mes-1')).toBeTruthy());

    await fireEvent.press(getByTestId(`disponibilidad-mes-${MES_ACTUAL}`));
    await fireEvent.press(getByTestId('disponibilidad-dia-semana-LUNES'));
    await fireEvent.press(getByTestId('disponibilidad-hora-18:00'));
    await fireEvent.press(getByTestId('disponibilidad-base-aplicar'));

    await waitFor(() => {
      expect(aplicarConfiguracionBaseDisponibilidadMock).toHaveBeenCalledWith('c1', {
        anio: ANIO_ACTUAL,
        meses: [MES_ACTUAL],
        diasSemana: ['LUNES'],
        horas: ['18:00'],
      });
      expect(obtenerCalendarioDisponibilidadMock).toHaveBeenCalledTimes(2);
    });
  });

  it('envío incompleto del formulario base se bloquea en cliente', async () => {
    const { getByTestId, getByText } = await renderWithProviders(<CourtAvailabilityScreen />);
    await waitFor(() => expect(getByTestId('disponibilidad-base-aplicar')).toBeTruthy());

    expect(getByText('Elegí al menos un mes, un día de la semana y una hora para poder aplicar.')).toBeTruthy();
    await fireEvent.press(getByTestId('disponibilidad-base-aplicar'));

    expect(aplicarConfiguracionBaseDisponibilidadMock).not.toHaveBeenCalled();
  });

  it('cambiar el filtro de mes del calendario vuelve a consultar', async () => {
    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);
    await waitFor(() => expect(obtenerCalendarioDisponibilidadMock).toHaveBeenCalledWith('c1', ANIO_ACTUAL, MES_ACTUAL));

    const otroMes = MES_ACTUAL === 1 ? 2 : 1;
    await fireEvent.press(getByTestId('disponibilidad-filtro-mes'));
    await fireEvent.press(getByTestId(`disponibilidad-filtro-mes-opcion-${otroMes}`));

    await waitFor(() => expect(obtenerCalendarioDisponibilidadMock).toHaveBeenCalledWith('c1', ANIO_ACTUAL, otroMes));
  });

  it('tocar un día abre el modal y consulta su detalle', async () => {
    obtenerCalendarioDisponibilidadMock.mockResolvedValue({ items: [{ fecha: FECHA_1, estadoDia: 'DISPONIBLE' }] });
    obtenerDetalleDiaDisponibilidadMock.mockResolvedValue({
      fecha: FECHA_1,
      estadoDia: 'DISPONIBLE',
      franjas: [
        { horaInicio: '18:00', horaFin: '19:00', estado: 'DISPONIBLE' },
        { horaInicio: '19:00', horaFin: '20:00', estado: 'NO_DISPONIBLE' },
      ],
    });

    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);
    await waitFor(() => expect(getByTestId(`disponibilidad-dia-${FECHA_1}`)).toBeTruthy());

    await fireEvent.press(getByTestId(`disponibilidad-dia-${FECHA_1}`));

    await waitFor(() => {
      expect(obtenerDetalleDiaDisponibilidadMock).toHaveBeenCalledWith('c1', FECHA_1);
      expect(getByTestId('disponibilidad-franja-18:00')).toBeTruthy();
    });
  });

  it('cambiar el estado del día refresca el modal y el calendario', async () => {
    obtenerCalendarioDisponibilidadMock.mockResolvedValue({ items: [{ fecha: FECHA_1, estadoDia: 'DISPONIBLE' }] });
    obtenerDetalleDiaDisponibilidadMock.mockResolvedValue({ fecha: FECHA_1, estadoDia: 'DISPONIBLE', franjas: [] });
    editarEstadoDiaDisponibilidadMock.mockResolvedValue({ fecha: FECHA_1, estadoDia: 'NO_DISPONIBLE', franjas: [] });

    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);
    await waitFor(() => expect(getByTestId(`disponibilidad-dia-${FECHA_1}`)).toBeTruthy());
    await fireEvent.press(getByTestId(`disponibilidad-dia-${FECHA_1}`));
    await waitFor(() => expect(getByTestId('disponibilidad-dia-estado')).toBeTruthy());

    const selectorEstadoDia = within(getByTestId('disponibilidad-dia-estado'));
    await fireEvent.press(selectorEstadoDia.getByText('No disponible'));

    await waitFor(() => {
      expect(editarEstadoDiaDisponibilidadMock).toHaveBeenCalledWith('c1', FECHA_1, 'NO_DISPONIBLE');
    });
  });

  it('marcar una franja como ocupada manualmente refresca solo esa franja', async () => {
    obtenerCalendarioDisponibilidadMock.mockResolvedValue({ items: [{ fecha: FECHA_1, estadoDia: 'DISPONIBLE' }] });
    obtenerDetalleDiaDisponibilidadMock.mockResolvedValue({
      fecha: FECHA_1,
      estadoDia: 'DISPONIBLE',
      franjas: [{ horaInicio: '18:00', horaFin: '19:00', estado: 'DISPONIBLE' }],
    });
    editarFranjaDisponibilidadMock.mockResolvedValue({
      fecha: FECHA_1,
      estadoDia: 'DISPONIBLE',
      franjas: [{ horaInicio: '18:00', horaFin: '19:00', estado: 'OCUPADA' }],
    });

    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);
    await waitFor(() => expect(getByTestId(`disponibilidad-dia-${FECHA_1}`)).toBeTruthy());
    await fireEvent.press(getByTestId(`disponibilidad-dia-${FECHA_1}`));
    await waitFor(() => expect(getByTestId('disponibilidad-franja-18:00-OCUPADA')).toBeTruthy());

    await fireEvent.press(getByTestId('disponibilidad-franja-18:00-OCUPADA'));

    await waitFor(() => {
      expect(editarFranjaDisponibilidadMock).toHaveBeenCalledWith('c1', FECHA_1, '18:00', 'OCUPADA');
    });
  });

  it('el calendario muestra un encabezado con los 7 días de la semana', async () => {
    obtenerCalendarioDisponibilidadMock.mockResolvedValue({ items: [{ fecha: FECHA_1, estadoDia: 'DISPONIBLE' }] });

    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);

    await waitFor(() => expect(getByTestId('disponibilidad-calendario-encabezado')).toBeTruthy());
    const encabezado = within(getByTestId('disponibilidad-calendario-encabezado'));
    for (const dia of ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']) {
      expect(encabezado.getByText(dia)).toBeTruthy();
    }
  });

  it('un mes sin ninguna configuración no pinta ningún día como disponible (verde)', async () => {
    obtenerCalendarioDisponibilidadMock.mockResolvedValue(calendarioVacio());

    const { getByTestId } = await renderWithProviders(<CourtAvailabilityScreen />);

    await waitFor(() => expect(getByTestId(`disponibilidad-dia-${FECHA_1}`)).toBeTruthy());

    const celda = getByTestId(`disponibilidad-dia-${FECHA_1}`);
    const estilo = StyleSheet.flatten(celda.props.style);
    expect(estilo.backgroundColor).not.toBe(lightColors.success);
    expect(estilo.backgroundColor).toBe(lightColors.warning);
  });

  it('error de red al consultar el calendario muestra mensaje con opción de reintentar', async () => {
    obtenerCalendarioDisponibilidadMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<CourtAvailabilityScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
