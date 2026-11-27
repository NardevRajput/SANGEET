const { app, BrowserWindow, shell, session, dialog, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: {
    standard: true,
    secure: true,
    supportFetchAPI: true,
    corsEnabled: true,
    stream: true
  }
}]);

let mainWindow;
const isDev = !app.isPackaged;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'assets', 'sangeet.ico'),
    backgroundColor: '#09090b',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('mailto:')) shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev) {
    await mainWindow.loadURL('http://localhost:5173');
  } else {
    const distRoot = path.resolve(__dirname, '..', 'dist');
    await protocol.handle('app', (request) => {
      const requestedPath = decodeURIComponent(new URL(request.url).pathname);
      const safePath = path.resolve(distRoot, `.${requestedPath}`);
      if (safePath !== distRoot && !safePath.startsWith(distRoot + path.sep)) {
        return new Response('Not found', { status: 404 });
      }
      const isFile = fs.existsSync(safePath) && fs.statSync(safePath).isFile();
      const filePath = isFile
        ? safePath
        : (!path.extname(safePath) ? path.join(distRoot, 'index.html') : null);
      if (!filePath) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(filePath).toString());
    });
    await mainWindow.loadURL('app://sangeet/index.html');
  }
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(async (webContents, permission, callback) => {
    const labels = { media: 'microphone or camera access', notifications: 'desktop notifications' };
    if (!labels[permission] || !mainWindow) return callback(false);
    const result = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['Allow', 'Block'],
      defaultId: 1,
      cancelId: 1,
      title: 'SANGEET permission request',
      message: `Allow SANGEET to use ${labels[permission]}?`
    });
    callback(result.response === 0);
  });

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
