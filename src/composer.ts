import { addDrop } from './api';
import { getElement, showToast } from './dom';

export function bindComposer() {
  const form = getElement<HTMLFormElement>('#compose-form');
  const note = getElement<HTMLTextAreaElement>('#note');
  const sendButton = getElement<HTMLButtonElement>('#send-text');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const text = note.value;
    if (!text.trim()) {
      note.focus();
      return;
    }
    if (sendButton.disabled) {
      return;
    }

    sendButton.disabled = true;
    try {
      await addDrop(text);
      if (note.value === text) {
        note.value = '';
      }
      showToast('Text is on the dock.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not drop note.');
    } finally {
      sendButton.disabled = false;
    }
  });

  note.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  bindFileUploads();
}

function bindFileUploads() {
  const fileInput = getElement<HTMLInputElement>('#file-input');
  const uploadButton = getElement('#upload-button');
  const dropZone = getElement('#drop-zone');

  uploadButton.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files) {
      void uploadFiles(fileInput.files);
    }
    fileInput.value = '';
  });

  function highlightDropZone(event: DragEvent) {
    if (event.dataTransfer?.types.includes('Files')) {
      event.preventDefault();
      dropZone.classList.add('dragging');
    }
  }

  dropZone.addEventListener('dragenter', highlightDropZone);
  dropZone.addEventListener('dragover', highlightDropZone);
  dropZone.addEventListener('dragleave', (event) => {
    if (!dropZone.contains(event.relatedTarget as Node | null)) {
      dropZone.classList.remove('dragging');
    }
  });

  dropZone.addEventListener('drop', (event) => {
    dropZone.classList.remove('dragging');

    const files = event.dataTransfer?.files;
    if (files?.length) {
      event.preventDefault();
      void uploadFiles(files);
    }
  });

  document.addEventListener('paste', (event) => {
    const files = event.clipboardData?.files;
    if (files?.length) {
      event.preventDefault();
      void uploadFiles(files);
    }
  });
}

async function uploadFiles(files: FileList) {
  const list = Array.from(files);
  if (list.length === 0) {
    return;
  }

  const singleFile = list.length === 1;
  showToast(singleFile ? 'Dropping file…' : `Dropping ${list.length} files…`);

  let failed = false;
  for (const file of list) {
    try {
      await addDrop(file);
    } catch (error) {
      failed = true;
      showToast(error instanceof Error ? error.message : 'Upload failed.');
    }
  }

  if (!failed) {
    showToast(singleFile ? 'File is on the dock.' : `${list.length} files are on the dock.`);
  }
}
