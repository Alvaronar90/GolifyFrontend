/** DTOs del contrato de backend citado en proposal.md (locations). Catálogo de solo lectura,
 * ya ordenado alfabéticamente por `descripcion` en la respuesta — el frontend no reordena. */

export interface Departamento {
  id: number;
  codigo: string;
  descripcion: string;
}

export interface Municipio {
  id: number;
  codigo: string;
  descripcion: string;
}
