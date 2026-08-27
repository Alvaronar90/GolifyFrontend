import { apiFetch } from '../../shared/api/httpClient';
import type { Departamento, Municipio } from './types';

export function obtenerDepartamentos(): Promise<Departamento[]> {
  return apiFetch<Departamento[]>('/locations/departments');
}

export function obtenerMunicipios(departamentoId: number): Promise<Municipio[]> {
  return apiFetch<Municipio[]>(`/locations/departments/${departamentoId}/municipalities`);
}
