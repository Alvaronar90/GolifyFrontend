import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { buscarJugadores } from '../api/playersApi';

const LARGO_MINIMO = 2;
const ESPERA_MS = 300;

/** Buscador de jugadores por nombre con espera corta entre teclas, para no consultar en cada letra. */
export function usePlayerSearch(texto: string) {
  const [consulta, setConsulta] = useState(texto.trim());

  useEffect(() => {
    const temporizador = setTimeout(() => setConsulta(texto.trim()), ESPERA_MS);
    return () => clearTimeout(temporizador);
  }, [texto]);

  return useQuery({
    queryKey: ['players', 'search', consulta],
    queryFn: () => buscarJugadores(consulta),
    enabled: consulta.length >= LARGO_MINIMO,
  });
}
