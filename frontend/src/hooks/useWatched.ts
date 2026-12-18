import {useCallback, useEffect, useRef, useState} from 'react';
import {watchedService, WatchedItem, WatchedItemType} from '@api/services/watchedService';

type WatchedKey = `${WatchedItemType}:${number}`;

function makeKey(type: WatchedItemType, id: number): WatchedKey {
  return `${type}:${id}`;
}

/**
 * Hook global pour gérer les éléments "suivis" (étoiles).
 *
 * Usage :
 *   const { isWatching, toggle, watchedItems, loading, reload } = useWatched();
 *
 * - isWatching(type, id)     → boolean — est-ce que cet élément est en suivi ?
 * - toggle(type, id, label, meta?) → appel API + mise à jour locale optimiste
 * - watchedItems             → tableau complet (pour l'écran Suivi)
 * - reload()                 → recharge depuis l'API
 */
export function useWatched() {
  const [watchedItems, setWatchedItems] = useState<WatchedItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Set de clés rapide pour les vérifications isWatching
  const watchedSet = useRef<Set<WatchedKey>>(new Set());

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const items = await watchedService.list();
      setWatchedItems(items);
      watchedSet.current = new Set(items.map(i => makeKey(i.item_type, i.item_id)));
    } catch {
      // silencieux — pas de toast ici
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const isWatching = useCallback(
    (type: WatchedItemType, id: number): boolean => {
      return watchedSet.current.has(makeKey(type, id));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [watchedItems], // recalcul à chaque changement de la liste
  );

  const toggle = useCallback(
    async (
      type: WatchedItemType,
      id: number,
      label: string,
      meta?: string,
    ) => {
      const key = makeKey(type, id);
      const wasWatching = watchedSet.current.has(key);

      // Mise à jour optimiste immédiate
      if (wasWatching) {
        watchedSet.current.delete(key);
        setWatchedItems(prev => prev.filter(i => !(i.item_type === type && i.item_id === id)));
      } else {
        watchedSet.current.add(key);
        const optimistic: WatchedItem = {
          id: -Date.now(), // id temporaire
          item_type: type,
          item_id: id,
          item_label: label,
          item_meta: meta ?? '',
          created_at: new Date().toISOString(),
        };
        setWatchedItems(prev => [optimistic, ...prev]);
      }

      try {
        const result = await watchedService.toggle({
          item_type: type,
          item_id: id,
          item_label: label,
          item_meta: meta ?? '',
        });

        // Resync depuis la réponse API
        if (result.watching && result.item) {
          // Remplace l'optimistic par l'item réel
          setWatchedItems(prev =>
            prev.map(i => (i.item_type === type && i.item_id === id ? result.item! : i)),
          );
        }
      } catch {
        // Rollback si l'appel échoue
        if (wasWatching) {
          watchedSet.current.add(key);
          await reload();
        } else {
          watchedSet.current.delete(key);
          setWatchedItems(prev => prev.filter(i => !(i.item_type === type && i.item_id === id)));
        }
      }
    },
    [reload],
  );

  return {watchedItems, loading, reload, isWatching, toggle};
}
