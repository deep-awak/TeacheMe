import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

export const queryPersister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'teachme-query-cache-v1',
  throttleTime: 1_000,
});
