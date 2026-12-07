import type { SettingsPatch } from '@/lib/ipc';

/** A settings patch that changes nothing, to spread with the one field to change. */
export const NO_CHANGE: SettingsPatch = {
  saveFolder: null,
  saveFormat: null,
  autoAction: null,
  magnifier: null,
  sound: null,
  flash: null,
  thumbnail: null,
  thumbnailDuration: null,
  alwaysOpenEditor: null,
  commitOnRelease: null,
  mode: null,
  toolbarPosition: null,
  launchAtStartup: null,
  checkUpdates: null,
  startMode: null,
  theme: null,
  includeCursor: null,
  nameTemplate: null,
  retention: null,
  recentColors: null,
  confirmClose: null,
  afterDraw: null,
};
