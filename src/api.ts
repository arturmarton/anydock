import type { DockSnapshot } from '../shared/dock';

const ITEMS_URL = '/api/items';

async function request(url: string, options?: RequestInit) {
  const response = await fetch(url, options);

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Something went wrong. Please try again.');
  }

  return response;
}

function itemUrl(id: string) {
  return `${ITEMS_URL}/${encodeURIComponent(id)}`;
}

export function itemFileUrl(id: string) {
  return `${itemUrl(id)}/file`;
}

export function addDrop(value: File | string) {
  const form = new FormData();
  form.append(typeof value === 'string' ? 'text' : 'file', value);
  return request(ITEMS_URL, { method: 'POST', body: form });
}

export function removeItem(id: string) {
  return request(itemUrl(id), { method: 'DELETE' });
}

export async function fetchItemFile(id: string) {
  const response = await request(itemFileUrl(id));
  return response.blob();
}

export function saveLifetime(lifetime: number) {
  return request('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lifetime }),
  });
}

export function listenForDockUpdates(onUpdate: (snapshot: DockSnapshot) => void) {
  const events = new EventSource('/api/events');
  events.addEventListener('update', (event: MessageEvent<string>) => {
    onUpdate(JSON.parse(event.data));
  });
}
