const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('sangeetDesktop', Object.freeze({
  platform: process.platform,
  version: process.versions.electron
}));
