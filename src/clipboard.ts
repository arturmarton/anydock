import type { DockFile } from '../shared/dock';
import { fetchItemFile } from './api';

export async function copyText(value: string, container: HTMLElement = document.body) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const field = document.createElement('textarea');
  field.value = value;
  field.className = 'sr-only';

  const focused = document.activeElement;
  container.append(field);

  try {
    field.select();
    if (!document.execCommand('copy')) {
      throw new Error('Could not copy the text.');
    }
  } finally {
    field.remove();
    if (focused instanceof HTMLElement) {
      focused.focus();
    }
  }
}

export async function copyImage(item: DockFile) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('Image copying is unavailable here. Download it instead.');
  }

  const file = fetchItemFile(item.id);
  await navigator.clipboard.write([new ClipboardItem({ [item.type]: file })]);
}
