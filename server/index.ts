import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { pruneExpiredItems } from './dock';
import { streamDockEvents } from './events';
import { addItem, downloadFile, listItems, removeItem, updateSettings } from './routes';

const api = new Hono();

api.get('/api/items', listItems);
api.get('/api/events', streamDockEvents);
api.post('/api/items', addItem);
api.get('/api/items/:id/file', downloadFile);
api.delete('/api/items/:id', removeItem);
api.put('/api/settings', updateSettings);

const app = new Hono();
app.route('/', api);
app.use('/*', serveStatic({ root: './dist' }));
app.get('*', serveStatic({ path: './dist/index.html' }));

const apiPort = 2011;
const hostname = '0.0.0.0';
const frontendPort = process.env.FRONTEND_PORT === undefined ? apiPort : Number(process.env.FRONTEND_PORT);
if (!Number.isInteger(frontendPort) || frontendPort < 1 || frontendPort > 65535) {
  throw new Error('FRONTEND_PORT must be an integer between 1 and 65535.');
}

setInterval(pruneExpiredItems, 1_000).unref();

const backend = frontendPort === apiPort ? app : api;
serve({ fetch: backend.fetch, port: apiPort, hostname }, (info) => {
  console.log(`Anydock is listening on http://localhost:${info.port}`);
});

if (frontendPort !== apiPort) {
  serve({ fetch: app.fetch, port: frontendPort, hostname }, (info) => {
    console.log(`Anydock frontend is listening on http://localhost:${info.port}`);
  });
}
