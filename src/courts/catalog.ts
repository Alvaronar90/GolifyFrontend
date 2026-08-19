/** Catálogo geográfico (D4 de design.md): constante en código, espejo del catálogo fijo del
 * backend (hoy: Pasto/Nariño). Cuando el backend lo promueva a endpoint, este es el único archivo
 * que cambia. */
export interface OpcionCiudad {
  ciudad: string;
  departamento: string;
}

export const CIUDADES_DISPONIBLES: OpcionCiudad[] = [{ ciudad: 'Pasto', departamento: 'Nariño' }];
