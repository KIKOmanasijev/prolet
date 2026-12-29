import { defineConfig } from 'vite';

/** The page asks for /version.json now and then; a different number means a new version is online. */
const build = process.env.VERCEL_DEPLOYMENT_ID ?? Date.now().toString(36);

export default defineConfig(({ command }) => ({
  server: { proxy: { '/api/ws': { target: `ws://localhost:${process.env.TOWN ?? 3101}`, ws: true } } },
  preview: { proxy: { '/api/ws': { target: `ws://localhost:${process.env.TOWN ?? 3101}`, ws: true } } },
  define: { __BUILD__: JSON.stringify(command === 'build' ? build : 'dev') },
  plugins: [{ name: 'version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) }); } }],
}));
