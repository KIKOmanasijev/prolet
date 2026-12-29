import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** The page asks for /version.json now and then; a different number means a new version is online. */
const build = process.env.VERCEL_DEPLOYMENT_ID ?? Date.now().toString(36);

/** Shown small in the corner: the number from package.json (raise it with every change) and the commit it was built from. */
function version() {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
  let commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? '';
  if (!commit) try { commit = execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* no git here */ }
  return `v${version}${commit && ` ${commit}`}`;
}

export default defineConfig(({ command }) => ({
  server: { proxy: { '/api/ws': { target: `ws://localhost:${process.env.TOWN ?? 3101}`, ws: true } } },
  preview: { proxy: { '/api/ws': { target: `ws://localhost:${process.env.TOWN ?? 3101}`, ws: true } } },
  define: { __BUILD__: JSON.stringify(command === 'build' ? build : 'dev'), __VERSION__: JSON.stringify(version()) },
  plugins: [{ name: 'version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) }); } }],
}));
