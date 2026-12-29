import { createApp } from '../server/app.js';
import { MAP } from '../shared/protocol.js';

// LISTEN needs a direct connection, not the pooled one
const { server } = createApp({
  databaseUrl: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  channel: `prolet${MAP}_${process.env.VERCEL_ENV ?? 'dev'}`, // people on different maps never meet,
});

export default server;
