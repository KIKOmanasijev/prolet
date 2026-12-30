import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** The page asks for /version.json now and then; a different number means a new version is online. */
const build = Date.now().toString(36);

/** Shown small in the corner: the number from package.json (raise it with every change) and the commit it was built from. */
function version() {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
  let commit = '';
  if (!commit) try { commit = execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* no git here */ }
  return `v${version}${commit && ` ${commit}`}`;
}

/** The 3D view and its first pictures are asked for while the page itself is still being read, unless somebody likes the map better. */
function ahead(): Plugin {
  return { name: 'ahead', apply: 'build', transformIndexHtml: { order: 'post', handler(html, { bundle }) {
    const all = Object.values(bundle ?? {}), view = all.find((f) => f.type === 'chunk' && f.facadeModuleId?.endsWith('/three/view.ts')), pic = (n: string) => all.find((f) => f.type === 'asset' && f.names.includes(n))?.fileName;
    if (!view || view.type !== 'chunk') return html;
    const list = [['modulepreload', view.fileName], ...view.imports.map((f) => ['modulepreload', f]), ...['first.webp', 'sky.webp'].map((n) => ['image', pic(n)])].filter(([, f]) => f);
    return html.replace('</head>', `<script>try { if (JSON.parse(localStorage.getItem('prolet') || '{}').view === 'map') throw 0; ${JSON.stringify(list)}.forEach(function (f) { var l = document.createElement('link'); l.rel = f[0] === 'image' ? 'preload' : f[0]; if (f[0] === 'image') l.as = f[0]; l.href = '/' + f[1]; document.head.appendChild(l); }); } catch (e) {}</script>\n</head>`);
  } } };
}

/** What the installed app can do, see SHELL in src/native.ts. Raise it when the pages need more; older apps then ask for the store. */
const SHELL = 1;
/** The list of all files with their hashes: the app compares it with what it has and fetches the rest. */
function bundle(): Plugin {
  let out = 'dist'; return { name: 'bundle', apply: 'build', configResolved(c) { out = resolve(c.root, c.build.outDir); }, closeBundle() {
    const files = (readdirSync(out, { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && !/^(version\.json|bundle\.json|\..*)$/.test(f.name)).map((f) => join(f.parentPath, f.name)).sort();
    mkdirSync(join(out, 'app'), { recursive: true }); writeFileSync(join(out, 'app/bundle.json'), JSON.stringify({ build, shell: SHELL, files: files.map((f) => [relative(out, f), createHash('sha256').update(readFileSync(f)).digest('hex')]) }));
  } };
}

export default defineConfig(({ command }) => ({
  server: { proxy: { '/api/ws': { target: `ws://localhost:${process.env.TOWN ?? 3101}`, ws: true }, '/api/stats': `http://localhost:${process.env.TOWN ?? 3101}`, '/api/account': { target: `http://localhost:${process.env.TOWN ?? 3101}` } } },
  preview: { proxy: { '/api/ws': { target: `ws://localhost:${process.env.TOWN ?? 3101}`, ws: true }, '/api/stats': `http://localhost:${process.env.TOWN ?? 3101}`, '/api/account': { target: `http://localhost:${process.env.TOWN ?? 3101}` } } },
  define: { __BUILD__: JSON.stringify(command === 'build' ? build : 'dev'), __VERSION__: JSON.stringify(version()) },
  // Phones a few years old, too
  build: { target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'], cssTarget: ['chrome87', 'safari14'] },
  worker: { format: 'es' },
  plugins: [ahead(), bundle(), { name: 'version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) }); } }],
}));
