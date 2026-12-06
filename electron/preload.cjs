'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const api = {
  isElectron: true,
  info: () => ipcRenderer.invoke('app:info'),
  openPath: (p) => ipcRenderer.invoke('app:open-path', p),
  openExternal: (url) => ipcRenderer.invoke('app:open-external', url),

  // window
  minimize: () => ipcRenderer.invoke('win:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('win:toggle-maximize'),
  close: () => ipcRenderer.invoke('win:close'),
  isMaximized: () => ipcRenderer.invoke('win:is-maximized'),
  onWindowState: (cb) => {
    const handler = (_e, value) => cb(value);
    ipcRenderer.on('win:state', handler);
    return () => ipcRenderer.removeListener('win:state', handler);
  },

  // dialogs
  saveFileDialog: (opts) => ipcRenderer.invoke('dialog:save-file', opts),
  openFileDialog: (opts) => ipcRenderer.invoke('dialog:open-file', opts),
  openDirDialog: (opts) => ipcRenderer.invoke('dialog:open-dir', opts),

  // files
  writeBinary: (path, base64) => ipcRenderer.invoke('file:write-binary', path, base64),
  readBinary: (path) => ipcRenderer.invoke('file:read-binary', path),
  readText: (path) => ipcRenderer.invoke('file:read-text', path),

  // db
  dbLoad: () => ipcRenderer.invoke('db:load'),
  dbSave: (base64) => ipcRenderer.invoke('db:save', base64),
  dbSize: () => ipcRenderer.invoke('db:size'),

  // clipboard & print
  copyImage: (dataUrl) => ipcRenderer.invoke('clipboard:write-image', dataUrl),
  printHtml: (html, opts) => ipcRenderer.invoke('print:html', html, opts),

  // backup
  backupCreate: (base64, name) => ipcRenderer.invoke('backup:create', base64, name),
  backupRestore: () => ipcRenderer.invoke('backup:restore'),
};

contextBridge.exposeInMainWorld('cc', api);
