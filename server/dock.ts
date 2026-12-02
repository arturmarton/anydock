import { randomUUID } from 'node:crypto';
import { DEFAULT_LIFETIME_MINUTES } from '../shared/dock';
import type { DockFile, DockItemMetadata, DockNote, DockSnapshot } from '../shared/dock';

type StoredFile = DockFile & { data: ArrayBuffer };
export type StoredItem = DockNote | StoredFile;

const MAX_DOCK_BYTES = 500 * 1024 * 1024;
const MILLISECONDS_PER_MINUTE = 60_000;

const items = new Map<string, StoredItem>();
const listeners = new Set<() => void>();
let lifetime = DEFAULT_LIFETIME_MINUTES;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function pruneExpiredItems() {
  const now = Date.now();
  let removed = false;

  for (const [id, item] of items) {
    if (item.expiresAt <= now) {
      items.delete(id);
      removed = true;
    }
  }

  if (removed) {
    notifyListeners();
  }
}

export function getDockSnapshot(): DockSnapshot {
  const newestFirst = [...items.values()].reverse();
  return {
    lifetime,
    items: newestFirst.map((item) => {
      if (item.kind === 'text') {
        return item;
      }

      const { data: _data, ...metadata } = item;
      return metadata;
    }),
  };
}

export function createItemMetadata(size: number): DockItemMetadata {
  const createdAt = Date.now();

  return {
    id: randomUUID(),
    size,
    createdAt,
    expiresAt: createdAt + lifetime * MILLISECONDS_PER_MINUTE,
  };
}

export function storeItem(item: StoredItem) {
  pruneExpiredItems();

  let totalBytes = item.size;
  for (const storedItem of items.values()) {
    totalBytes += storedItem.size;
  }

  if (totalBytes > MAX_DOCK_BYTES) {
    return false;
  }

  items.set(item.id, item);
  notifyListeners();
  return true;
}

export function findFile(id: string) {
  pruneExpiredItems();

  const item = items.get(id);
  if (item?.kind === 'file') {
    return item;
  }
}

export function deleteItem(id: string) {
  const deleted = items.delete(id);
  if (deleted) {
    notifyListeners();
  }
  return deleted;
}

export function setLifetime(minutes: number) {
  lifetime = minutes;
  notifyListeners();
}

export function subscribeToDock(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
