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

  // Start the write during the click; decoding can finish asynchronously.
  const png = fetchItemFile(item.id).then(toClipboardPng);
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
}

async function toClipboardPng(file: Blob): Promise<Blob> {
  if (file.type === 'image/png') {
    return file;
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not prepare this image for copying.');
    }
    context.drawImage(image, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((png) => {
        if (png) {
          resolve(png);
        } else {
          reject(new Error('Could not prepare this image for copying.'));
        }
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
