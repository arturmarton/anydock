import type { Context, Env } from 'hono';
import type { StoredItem } from './dock';
import {
  createItemMetadata,
  deleteItem,
  findFile,
  getDockSnapshot,
  pruneExpiredItems,
  setLifetime,
  storeItem,
} from './dock';

const MAX_TEXT_BYTES = 1024 * 1024;
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MULTIPART_ALLOWANCE_BYTES = 1024 * 1024;
const FILE_TOO_LARGE = { error: 'Files must be 100 MB or smaller.' };
const textEncoder = new TextEncoder();

export function listItems(context: Context) {
  pruneExpiredItems();
  return context.json(getDockSnapshot());
}

export async function addItem(context: Context) {
  const contentLength = Number(context.req.header('content-length') || 0);
  if (contentLength > MAX_FILE_BYTES + MULTIPART_ALLOWANCE_BYTES) {
    return context.json(FILE_TOO_LARGE, 413);
  }

  let form: FormData;
  try {
    form = await context.req.formData();
  } catch {
    return context.json({ error: 'Could not read the drop.' }, 400);
  }

  const file = form.get('file');
  if (file instanceof File) {
    if (file.size > MAX_FILE_BYTES) {
      return context.json(FILE_TOO_LARGE, 413);
    }

    const metadata = createItemMetadata(file.size);
    const data = await file.arrayBuffer();

    return saveDrop(context, {
      ...metadata,
      kind: 'file',
      name: file.name || 'Untitled file',
      type: file.type || 'application/octet-stream',
      data,
    });
  }

  const text = form.get('text');
  if (typeof text !== 'string' || !text.trim()) {
    return context.json({ error: 'Add some text or choose a file first.' }, 400);
  }

  const size = textEncoder.encode(text).length;
  if (size > MAX_TEXT_BYTES) {
    return context.json({ error: 'Text must be 1 MB or smaller.' }, 413);
  }

  return saveDrop(context, {
    ...createItemMetadata(size),
    kind: 'text',
    name: 'Text note',
    type: 'text/plain',
    text,
  });
}

function saveDrop(context: Context, item: StoredItem) {
  if (!storeItem(item)) {
    return context.json({ error: 'The dock is full. Remove a few items and try again.' }, 413);
  }

  return context.json({ id: item.id }, 201);
}

export function downloadFile(context: Context<Env, '/api/items/:id/file'>) {
  const file = findFile(context.req.param('id'));
  if (!file) {
    return context.json({ error: 'This item has left the dock.' }, 404);
  }

  return new Response(file.data, {
    headers: {
      'Content-Type': file.type,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function removeItem(context: Context<Env, '/api/items/:id'>) {
  if (!deleteItem(context.req.param('id'))) {
    return context.json({ error: 'Item not found.' }, 404);
  }

  return context.body(null, 204);
}

export async function updateSettings(context: Context) {
  let body: { lifetime?: unknown } | null;
  try {
    body = await context.req.json();
  } catch {
    return context.json({ error: 'Invalid settings.' }, 400);
  }

  const minutes = body?.lifetime;
  if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    return context.json({ error: 'Choose a lifetime between 1 and 1440 minutes.' }, 400);
  }

  setLifetime(minutes);
  return context.json({ lifetime: minutes });
}
