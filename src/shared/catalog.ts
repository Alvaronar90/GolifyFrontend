/** Catálogo geográfico de texto libre, usado por `teams`/`tournaments` (su contrato de backend
 * sigue siendo `ciudad`/`departamento` string, sin cambios — fuera de alcance de
 * `integrate-courts-locations-catalog`, que solo estructuró la ubicación de `courts`). Reubicado
 * desde `courts/catalog.ts` (eliminado) cuando `courts` pasó a `UbicacionSelect`. */
export interface OpcionCiudad {
  ciudad: string;
  departamento: string;
}

export const CIUDADES_DISPONIBLES: OpcionCiudad[] = [{ ciudad: 'Pasto', departamento: 'Nariño' }];
