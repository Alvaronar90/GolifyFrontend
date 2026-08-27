export type { Departamento, Municipio } from './api/types';
export { obtenerDepartamentos, obtenerMunicipios } from './api/locationsApi';
export { useDepartamentos } from './hooks/useDepartamentos';
export { useMunicipios } from './hooks/useMunicipios';
export { UbicacionSelect } from './components/UbicacionSelect';
export type { UbicacionValue, UbicacionSelectProps } from './components/UbicacionSelect';
