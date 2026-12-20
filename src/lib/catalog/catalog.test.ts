import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchArtifactBytes = vi.fn();
const terminate = vi.fn();

vi.mock('./artifact-fetch', () => ({ fetchArtifactBytes }));
vi.mock('$lib/landing/estimate', () => ({ recordLoad: vi.fn() }));
vi.mock('@duckdb/duckdb-wasm', () => ({
	selectBundle: async () => ({ mainModule: 'm', mainWorker: 'w', pthreadWorker: null }),
	ConsoleLogger: class {},
	AsyncDuckDB: class {
		instantiate = async () => {};
		connect = async () => ({
			insertArrowFromIPCStream: async () => {},
			query: async () => ({ get: () => ({ n: 1 }), toArray: () => [] })
		});
	}
}));

/** Catalog requests only: the thumbnails follow a successful load. */
const catalogLoads = () => fetchArtifactBytes.mock.calls.filter(([e]) => e === '/api/catalog').length;

/** The catalog is one per page, so each test gets a fresh module. */
async function fresh() {
	vi.resetModules();
	return import('./catalog.svelte');
}

describe('initCatalog', () => {
	beforeEach(() => {
		fetchArtifactBytes.mockReset().mockResolvedValue(new Uint8Array());
		terminate.mockReset();
		vi.stubGlobal('Worker', class {
			terminate = terminate;
		});
	});

	it('loads once, however many pages ask', async () => {
		const { initCatalog, catalog } = await fresh();
		await Promise.all([initCatalog(), initCatalog()]);
		await initCatalog();
		expect(catalog.status).toBe('ready');
		expect(catalogLoads()).toBe(1);
		expect(terminate).not.toHaveBeenCalled();
	});

	it('tries again on the next call after a failure', async () => {
		fetchArtifactBytes.mockRejectedValueOnce(new Error('offline'));
		const { initCatalog, catalog } = await fresh();
		await initCatalog();
		expect(catalog.status).toBe('error');
		expect(catalog.error).toBe('offline');

		await initCatalog();
		expect(catalog.status).toBe('ready');
		expect(catalog.error).toBeNull();
		expect(catalogLoads()).toBe(2);
	});

	it('shares one retry between callers', async () => {
		fetchArtifactBytes.mockRejectedValueOnce(new Error('offline'));
		const { initCatalog } = await fresh();
		await initCatalog();
		await Promise.all([initCatalog(), initCatalog()]);
		expect(catalogLoads()).toBe(2);
	});

	it('shuts down the failed database, and queries say the catalog is not ready', async () => {
		fetchArtifactBytes.mockRejectedValueOnce(new Error('offline'));
		const { initCatalog, query } = await fresh();
		await initCatalog();
		expect(terminate).toHaveBeenCalledTimes(1);
		await expect(query('SELECT 1')).rejects.toThrow('catalog is not ready');
	});
});
