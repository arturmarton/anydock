import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { pruneExpiredItems } from './dock';
import { streamDockEvents } from './events';
import { addItem, downloadFile, listItems, removeItem, updateSettings } from './routes';

const app = new Hono();

app.get('/api/items', listItems);
app.get('/api/events', streamDockEvents);
app.post('/api/items', addItem);
app.get('/api/items/:id/file', downloadFile);
app.delete('/api/items/:id', removeItem);
app.put('/api/settings', updateSettings);

app.use('/*', serveStatic({ root: './dist' }));
app.get('*', serveStatic({ path: './dist/index.html' }));

setInterval(pruneExpiredItems, 1_000).unref();

serve({ fetch: app.fetch, port: 2011, hostname: '0.0.0.0' }, (info) => {
  console.log(`Anydock is listening on http://localhost:${info.port}`);
});
