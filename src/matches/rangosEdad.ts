import type { OpcionSelect } from '../shared/components/Select';
import type { RangoEdad } from './api/types';

/** Categorías de edad con la edad que comprende cada una — mismos límites que aplica el backend
 * (encuentro-creacion-completa). Compartidas por creación, búsqueda y detalle de encuentros. */
export const OPCIONES_RANGO_EDAD: OpcionSelect<RangoEdad>[] = [
  { value: 'INFANTIL', label: 'Infantil (0 a 13 años)' },
  { value: 'JUVENIL', label: 'Juvenil (14 a 18 años)' },
  { value: 'LIBRE', label: 'Libre (cualquier edad)' },
  { value: 'SENIOR', label: 'Senior (50 años en adelante)' },
  { value: 'PERSONALIZADO', label: 'Personalizada' },
];

export const ETIQUETA_RANGO_EDAD: Record<string, string> = Object.fromEntries(
  OPCIONES_RANGO_EDAD.map((opcion) => [opcion.value, opcion.label]),
);
