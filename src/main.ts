import './style.css';
import { DEFAULT_LIFETIME_MINUTES } from '../shared/dock';
import { listenForDockUpdates } from './api';
import { bindComposer } from './composer';
import { bindPreviewDialog, bindSettingsDialog } from './dialogs';
import { bindDockBoard } from './dock-board';

let lifetime = DEFAULT_LIFETIME_MINUTES;

bindComposer();
bindSettingsDialog(() => lifetime);

const openPreview = bindPreviewDialog();
const updateBoard = bindDockBoard(openPreview);

listenForDockUpdates((snapshot) => {
  lifetime = snapshot.lifetime;
  updateBoard(snapshot.items);
});
