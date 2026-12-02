let toastTimer: ReturnType<typeof setTimeout>;

export function getElement<T extends HTMLElement = HTMLElement>(selector: string) {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing page element: ${selector}`);
  }
  return element;
}

export function showToast(message: string) {
  const toast = getElement('#toast');

  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 3_200);
}
