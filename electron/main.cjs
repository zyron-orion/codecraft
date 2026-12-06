'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, session, clipboard, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');

const isDev = !!process.env.VITE_DEV_SERVER_URL;
const APP_DIR = path.join(app.getPath('userData'), 'codecraft-data');

let mainWindow = null;

function ensureDataDir() {
  if (!fsSync.existsSync(APP_DIR)) fsSync.mkdirSync(APP_DIR, { recursive: true });
  return APP_DIR;
}

function dbPath() {
  return path.join(ensureDataDir(), 'codecraft.db');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    show: false,
    frame: false,
    backgroundColor: '#0B0B0C',
    title: 'CODECRAFT',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());

  // Never let the app navigate away from its own bundle; open real links in the OS browser instead.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const current = mainWindow.webContents.getURL();
    if (!url.startsWith(current.split('#')[0].split('?')[0].slice(0, 60)) && !url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  mainWindow.on('maximize', () => mainWindow.webContents.send('win:state', true));
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('win:state', false));
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  ensureDataDir();

  // Camera access is allowed only for the app's own pages and only for media (no geo/mic).
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback, details) => {
    const url = (details && details.requestingUrl) || wc.getURL() || '';
    const ownOrigin = url.startsWith('file://') || url.startsWith('http://localhost:5178');
    callback(permission === 'media' && ownOrigin);
  });

  // Production hardening: strict CSP for the packaged renderer.
  if (!isDev) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'",
          ],
        },
      });
    });
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* ------------------------------------------------------------------ *
 * Window controls
 * ------------------------------------------------------------------ */
ipcMain.handle('win:minimize', () => mainWindow && mainWindow.minimize());
ipcMain.handle('win:toggle-maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
  return mainWindow.isMaximized();
});
ipcMain.handle('win:close', () => mainWindow && mainWindow.close());
ipcMain.handle('win:is-maximized', () => (mainWindow ? mainWindow.isMaximized() : false));

/* ------------------------------------------------------------------ *
 * App info / paths
 * ------------------------------------------------------------------ */
ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  electron: process.versions.electron,
  chrome: process.versions.chrome,
  node: process.versions.node,
  platform: process.platform,
  arch: process.arch,
  userData: app.getPath('userData'),
  dataDir: APP_DIR,
  dbPath: dbPath(),
  downloads: app.getPath('downloads'),
  pictures: app.getPath('pictures'),
  documents: app.getPath('documents'),
}));

ipcMain.handle('app:open-path', async (_e, target) => {
  if (typeof target !== 'string' || !path.isAbsolute(target)) return false;
  const err = await shell.openPath(target);
  return err === '';
});

ipcMain.handle('app:open-external', async (_e, url) => {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false;
  await shell.openExternal(url);
  return true;
});

/* ------------------------------------------------------------------ *
 * Dialogs
 * ------------------------------------------------------------------ */
ipcMain.handle('dialog:save-file', async (_e, opts) => {
  const res = await dialog.showSaveDialog(mainWindow, {
    title: opts?.title || 'Save',
    defaultPath: opts?.defaultPath,
    filters: opts?.filters || [{ name: 'All files', extensions: ['*'] }],
  });
  return res.canceled ? null : res.filePath;
});

ipcMain.handle('dialog:open-file', async (_e, opts) => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: opts?.title || 'Open',
    properties: opts?.multiple ? ['openFile', 'multiSelections'] : ['openFile'],
    filters: opts?.filters,
  });
  if (res.canceled) return null;
  if (!opts?.multiple) return res.filePaths[0];
  return res.filePaths;
});

ipcMain.handle('dialog:open-dir', async (_e, opts) => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: opts?.title || 'Choose folder',
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: opts?.defaultPath,
  });
  return res.canceled ? '' : res.filePaths[0];
});

/* ------------------------------------------------------------------ *
 * Files
 * ------------------------------------------------------------------ */
ipcMain.handle('file:write-binary', async (_e, filePath, base64) => {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) {
    return { ok: false, error: 'invalid-path' };
  }
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, Buffer.from(base64, 'base64'));
    return { ok: true, path: filePath };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

ipcMain.handle('file:read-binary', async (_e, filePath) => {
  try {
    const buf = await fs.readFile(filePath);
    return { ok: true, base64: buf.toString('base64') };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

ipcMain.handle('file:read-text', async (_e, filePath) => {
  try {
    const text = await fs.readFile(filePath, 'utf8');
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

/* ------------------------------------------------------------------ *
 * Local SQLite database (raw bytes handled by the renderer's sql.js)
 * ------------------------------------------------------------------ */
ipcMain.handle('db:load', async () => {
  try {
    if (!fsSync.existsSync(dbPath())) return null;
    const buf = await fs.readFile(dbPath());
    return buf.toString('base64');
  } catch {
    return null;
  }
});

ipcMain.handle('db:save', async (_e, base64) => {
  try {
    const tmp = dbPath() + '.tmp';
    await fs.writeFile(tmp, Buffer.from(base64, 'base64'));
    await fs.rename(tmp, dbPath());
    return { ok: true, size: Buffer.from(base64, 'base64').length };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

ipcMain.handle('db:size', async () => {
  try {
    const st = await fs.stat(dbPath());
    return st.size;
  } catch {
    return 0;
  }
});

/* ------------------------------------------------------------------ *
 * Clipboard image
 * ------------------------------------------------------------------ */
ipcMain.handle('clipboard:write-image', async (_e, dataUrl) => {
  try {
    const img = nativeImage.createFromDataURL(dataUrl);
    if (img.isEmpty()) return false;
    clipboard.writeImage(img);
    return true;
  } catch {
    return false;
  }
});

/* ------------------------------------------------------------------ *
 * Printing
 * ------------------------------------------------------------------ */
ipcMain.handle('print:html', async (_e, html, opts) => {
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      show: false,
      backgroundColor: '#ffffff',
      webPreferences: { javascript: false, contextIsolation: true, sandbox: true },
    });
    const done = (ok, err) => {
      resolve({ ok, error: err ? String(err) : undefined });
      if (!win.isDestroyed()) win.destroy();
    };
    win.webContents.once('did-finish-load', () => {
      win.webContents.print(
        {
          silent: false,
          printBackground: true,
          margins: opts?.margins,
          pageSize: opts?.pageSize,
          landscape: !!opts?.landscape,
        },
        (success, failureReason) => done(success, success ? null : failureReason),
      );
    });
    win.webContents.once('did-fail-load', () => done(false, 'load-failed'));
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  });
});

/* ------------------------------------------------------------------ *
 * Backup / restore helpers
 * ------------------------------------------------------------------ */
ipcMain.handle('backup:create', async (_e, payloadBase64, defaultName) => {
  const res = await dialog.showSaveDialog(mainWindow, {
    title: 'Backup',
    defaultPath: defaultName,
    filters: [{ name: 'CODECRAFT backup', extensions: ['ccbackup'] }],
  });
  if (res.canceled || !res.filePath) return null;
  await fs.writeFile(res.filePath, Buffer.from(payloadBase64, 'base64'));
  return res.filePath;
});

ipcMain.handle('backup:restore', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Restore',
    properties: ['openFile'],
    filters: [{ name: 'CODECRAFT backup', extensions: ['ccbackup', 'json', 'zip'] }],
  });
  if (res.canceled) return null;
  return res.filePaths[0];
});
