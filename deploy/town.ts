/** The town on our own server: one process for everybody, so no database is needed. Only Caddy talks to it. */
import { createApp } from '../server/app.js';

const port = Number(process.env.TOWN ?? 3101);
const app = createApp({ squeeze: true, limits: { players: Number(process.env.PLAYERS ?? 350), voices: Number(process.env.VOICES ?? 900) } });
app.server.listen({ port, host: '127.0.0.1', backlog: 4096 }, () => console.log(`town server on 127.0.0.1:${port}`));
process.on('SIGTERM', () => { app.close(); process.exit(0); });
