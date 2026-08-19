import { useQuery } from '@tanstack/react-query';

import { obtenerNotificaciones } from '../api/notificationsApi';

/** D3 de design.md: reusa GET /notifications con leida=false&limit=1 en vez de un endpoint de conteo
 * que el backend no expone. */
export function useUnreadCount() {
  const query = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => obtenerNotificaciones({ leida: false, limit: 1 }),
  });

  return { ...query, hayNoLeidas: (query.data?.items?.length ?? 0) > 0 };
}
