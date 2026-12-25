import { saveLifetime } from './api';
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
