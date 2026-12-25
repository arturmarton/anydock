import type { DockItem } from '../shared/dock';
import { itemFileUrl, removeItem } from './api';
import { copyText } from './clipboard';
import { getElement, showToast } from './dom';
import { icon } from './icons';

const EMPTY_BOARD = `
  <div class="empty-state">
    <span class="panel-mark">${icon('anchor', 31)}</span>
    <h3>All quiet at the dock.</h3>
    <p>New shares will show up here.</p>
  </div>
`;

export function bindDockBoard() {
  const board = getElement('#items');
  let items: DockItem[] = [];

  board.innerHTML = EMPTY_BOARD;
  board.addEventListener('click', async (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest<HTMLButtonElement>('button[data-action]');
    const id = button?.closest<HTMLElement>('[data-id]')?.dataset.id;
    const item = items.find((entry) => entry.id === id);
    if (!button || !item) {
      return;
    }

    try {
      switch (button.dataset.action) {
        case 'delete':
          await removeItem(item.id);
          showToast('Removed from the dock.');
          break;
        case 'copy':
          if (item.kind === 'text') {
            await copyText(item.text);
            showToast('Text copied.');
          }
          break;
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not complete that action.');
    }
  });

  setInterval(() => {
    for (const time of board.querySelectorAll<HTMLElement>('[data-created]')) {
      time.textContent = formatItemAge(Number(time.dataset.created));
    }
  }, 15_000);

  return function updateBoard(nextItems: DockItem[]) {
    const changed = nextItems.length !== items.length
      || nextItems.some((item, index) => item.id !== items[index]?.id);
    items = nextItems;

    if (changed) {
      board.innerHTML = items.length ? items.map(renderItemCard).join('') : EMPTY_BOARD;
    }
  };
}

const itemIcons = {
  Text: 'note',
  File: 'file',
  Image: 'image',
} as const;

function renderItemCard(item: DockItem) {
  const kind = getDisplayKind(item);
  const title = item.kind === 'file' ? item.name : item.text.trim().split(/\r?\n/, 1)[0].slice(0, 160);
  const createdAt = new Date(item.createdAt).toISOString();
  const expiresAt = new Date(item.expiresAt).toLocaleString();

  return `
    <article class="item-card${kind === 'Image' ? ' item-card-image' : ''}" data-id="${escapeHtml(item.id)}">
      ${kind === 'Image' ? `
        <img class="item-thumbnail" src="${itemFileUrl(item.id)}" alt="${escapeHtml(title)}"
          loading="lazy" decoding="async" width="144" height="144">
      ` : `<span class="item-mark item-mark-${kind.toLowerCase()}">${icon(itemIcons[kind], 29)}</span>`}
      <div class="item-details">
        ${renderItemName(item, title)}
        <div class="item-meta">
          <span>${kind}</span>
          ${item.kind === 'file' ? `<span>${formatSize(item.size)}</span>` : ''}
          <time data-created="${item.createdAt}" datetime="${createdAt}" title="Expires ${escapeHtml(expiresAt)}">
            ${formatItemAge(item.createdAt)}
          </time>
        </div>
      </div>
      <div class="item-actions">
        ${renderItemActions(item)}
      </div>
    </article>
  `;
}

function getDisplayKind(item: DockItem) {
  if (item.kind === 'text') {
    return 'Text';
  }
  return item.type.startsWith('image/') ? 'Image' : 'File';
}

function renderItemName(item: DockItem, title: string) {
  const label = escapeHtml(title);
  const link = item.kind === 'text' ? getWebLink(item.text.trim()) : null;
  const attributes = `class="item-name" title="${label}"`;

  if (link) {
    return `
      <a ${attributes} href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${label}</a>
    `;
  }

  if (item.kind === 'text') {
    return `<span class="item-name item-name-text">${escapeHtml(item.text)}</span>`;
  }

  return `<span ${attributes}>${label}</span>`;
}

function renderItemActions(item: DockItem) {
  const removeTitle = item.kind === 'file' ? `Remove ${item.name}` : 'Remove text';
  const removeButton = renderActionButton('delete', removeTitle);

  if (item.kind === 'text') {
    return renderActionButton('copy', 'Copy text') + removeButton;
  }

  const downloadTitle = escapeHtml(`Download ${item.name}`);
  return `
    <a class="icon-button" href="${itemFileUrl(item.id)}" download title="${downloadTitle}"
      aria-label="${downloadTitle}">${icon('download', 22)}</a>
    ${removeButton}
  `;
}

function renderActionButton(action: 'copy' | 'delete', title: string) {
  const label = escapeHtml(title);
  const glyph = icon(action === 'delete' ? 'trash' : 'copy', 22);

  return `
    <button class="icon-button" type="button" data-action="${action}" title="${label}"
      aria-label="${label}">${glyph}</button>
  `;
}

function getWebLink(value: string) {
  if (!/^(?:https?:\/\/|www\.)[^\s]+$/i.test(value)) {
    return null;
  }

  try {
    const address = /^www\./i.test(value) ? `https://${value}` : value;
    return new URL(address).href;
  } catch {
    return null;
  }
}

const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

function formatSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 ** 2) {
    return `${Number((bytes / 1024).toFixed(1))} KB`;
  }
  return `${Number((bytes / 1024 ** 2).toFixed(1))} MB`;
}

function formatItemAge(time: number) {
  const minutes = Math.floor((Date.now() - time) / 60_000);
  if (minutes < 1) {
    return 'Just now';
  }
  if (minutes < 60) {
    return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
  }

  const hours = Math.floor(minutes / 60);
  return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
}
