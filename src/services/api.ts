/**
 * Service layer. Screens never import mock data directly: they read the
 * catalog that this service loads into the store at start-up.
 *
 * To connect a real backend, implement `TindyApi` with HTTP calls and
 * export it as `api` below. Order mutations live in the store today
 * (see src/store/useStore.ts); each one is a single function, ready to be
 * forwarded to an API endpoint.
 */
import { MOCK_CATALOG } from '@/data/catalog';
import type { Catalog } from '@/logic/types';

export interface TindyApi {
  getCatalog(): Promise<Catalog>;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const mockApi: TindyApi = {
  async getCatalog() {
    await wait(0);
    // Deep copy so nothing can mutate the source mock.
    return JSON.parse(JSON.stringify(MOCK_CATALOG)) as Catalog;
  },
};

export const api: TindyApi = mockApi;
