const icons = {
  anchor: `
    <path d="M12 5.5V22m-4-12h8M3 16c0 3 4 5 9 6 5-1 9-3 9-6M3 18v-2h2m14 0h2v2"/>
    <circle cx="12" cy="3.5" r="2"/>
  `,
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h5m-10 4h6m-6 4h6"/>',
  image: `
    <rect x="3" y="4" width="18" height="16" rx="2"/>
    <circle cx="8.5" cy="9" r="1"/>
    <path d="m4 18 5-5 3 3 3-4 5 6"/>
  `,
  note: '<path d="M8 6h12M8 12h12M8 18h12M3 6h1m-1 6h1m-1 6h1"/>',
  copy: `
    <rect x="8" y="8" width="11" height="12" rx="1.5"/>
    <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>
  `,
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
};

type IconName = keyof typeof icons;

export function icon(name: IconName, size: number) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      ${icons[name]}
    </svg>
  `;
}
