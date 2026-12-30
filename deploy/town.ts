/** The town on our own server: one process for everybody, so no database is needed. Only Caddy talks to it. */
import { createApp } from '../server/app.js';

const port = Number(process.env.TOWN ?? 3101);
// systemd names the folder for the numbers; a trial start has none and counts nothing
const dir = process.env.STATE_DIRECTORY;
const app = createApp({ squeeze: true, stats: dir ? `${dir}/stats.json` : undefined, purses: dir ? `${dir}/purses.json` : undefined, town: dir ? `${dir}/town.json` : undefined, accounts: dir ? `${dir}/accounts.json` : undefined, safety: dir ? `${dir}/safety.json` : undefined, voicemail: dir ? `${dir}/voicemail` : undefined, limits: { players: Number(process.env.PLAYERS ?? 350), voices: Number(process.env.VOICES ?? 900) } });
app.server.listen({ port, host: '127.0.0.1', backlog: 4096 }, () => console.log(`town server on 127.0.0.1:${port}`));
process.on('SIGTERM', () => { app.close(); process.exit(0); });
