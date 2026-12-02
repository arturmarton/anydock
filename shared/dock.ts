export const DEFAULT_LIFETIME_MINUTES = 10;

export type DockItemMetadata = {
  id: string;
  size: number;
  createdAt: number;
  expiresAt: number;
};

export type DockNote = DockItemMetadata & {
  kind: 'text';
  name: string;
  type: 'text/plain';
  text: string;
};

export type DockFile = DockItemMetadata & {
  kind: 'file';
  name: string;
  type: string;
};

export type DockItem = DockNote | DockFile;

export type DockSnapshot = {
  lifetime: number;
  items: DockItem[];
};
