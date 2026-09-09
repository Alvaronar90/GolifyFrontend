/** Las 24 horas en punto del día, valor interno "HH:mm" (24h, lo que consume el backend) y
 * etiqueta en formato 12h para mostrar (Sección 2.1 del requisito: "12:00 AM", "1:00 AM", ...). */
export interface HoraDelDia {
  valor: string;
  etiqueta: string;
}

export function etiqueta12h(hora24: string): string {
  const [horaStr] = hora24.split(':');
  const hora = Number(horaStr);
  const periodo = hora < 12 ? 'AM' : 'PM';
  const hora12 = hora % 12 === 0 ? 12 : hora % 12;
  return `${hora12}:00 ${periodo}`;
}

export const HORAS_DEL_DIA: HoraDelDia[] = Array.from({ length: 24 }, (_, hora) => {
  const valor = `${String(hora).padStart(2, '0')}:00`;
  return { valor, etiqueta: etiqueta12h(valor) };
});
