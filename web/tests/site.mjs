import { createServer } from 'vite';

/**
 * Loads a module as the pages of one site have it: `home`, `blog`, `wiki` or `docs` (src/config/sites.mjs).
 * Without Vite, as in most tests, modules are the homepage's.
 */
export async function moduleOn(t, site, file) {
  const server = await createServer({
    configFile: false,
    logLevel: 'silent',
    define: { 'import.meta.env.VITE_SITE': JSON.stringify(site) },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  return server.ssrLoadModule(file);
}
