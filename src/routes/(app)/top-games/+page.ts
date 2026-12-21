// Runs entirely in the browser (DuckDB-WASM over the catalog artifact), so opt out of SSR —
// same as Discover. The `(app)` layout guard (server load) still applies.
export const ssr = false;
