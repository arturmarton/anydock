import type { DockItem } from '../shared/dock';
import { itemFileUrl, saveLifetime } from './api';
import { copyImage, copyText } from './clipboard';
import { getElement, showToast } from './dom';

function bindDialogClose(dialog: HTMLDialogElement, closeButton: HTMLElement) {
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

export function bindSettingsDialog(getLifetime: () => number) {
  const dialog = getElement<HTMLDialogElement>('#settings-dialog');
  const lifetimeInput = getElement<HTMLInputElement>('#lifetime');
  const message = getElement('#settings-message');

  bindDialogClose(dialog, getElement('#settings-close'));
  getElement('#settings-open').addEventListener('click', () => {
    lifetimeInput.value = String(getLifetime());
    message.textContent = '';
    dialog.showModal();
  });

  getElement('#settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    try {
      await saveLifetime(Number(lifetimeInput.value));
      dialog.close();
      showToast('Dock settings saved.');
    } catch (error) {
      message.textContent = error instanceof Error ? error.message : 'Could not save settings.';
    }
  });
}

export function bindPreviewDialog() {
  const dialog = getElement<HTMLDialogElement>('#preview-dialog');
  const title = getElement('#preview-title');
  const content = getElement('#preview-content');
  const copyButton = getElement('#preview-copy');
  const copyLabel = getElement('#preview-copy span');
  const message = getElement('#preview-message');
  let previewItem: DockItem | undefined;

  bindDialogClose(dialog, getElement('#preview-close'));
  copyButton.addEventListener('click', async () => {
    if (!previewItem) {
      return;
    }

    try {
      if (previewItem.kind === 'file') {
        await copyImage(previewItem);
        message.textContent = 'Image copied.';
      } else {
        await copyText(previewItem.text, dialog);
        message.textContent = 'Note copied.';
      }
    } catch (error) {
      message.textContent = error instanceof Error ? error.message : 'Could not copy this item.';
    }
  });

  return function openPreview(item: DockItem) {
    previewItem = item;
    message.textContent = '';

    if (item.kind === 'file') {
      const image = document.createElement('img');
      image.className = 'preview-image';
      image.src = itemFileUrl(item.id);
      image.alt = item.name;

      title.textContent = item.name;
      copyLabel.textContent = 'Copy image';
      content.replaceChildren(image);
    } else {
      const text = document.createElement('p');
      text.className = 'preview-text';
      text.textContent = item.text;

      title.textContent = 'Text note';
      copyLabel.textContent = 'Copy note';
      content.replaceChildren(text);
    }

    dialog.showModal();
  };
}
