// Windows app: opens one hotel app from the copy of the web pages inside the app, so it works without internet.
const { app, BrowserWindow, protocol, net, shell, Menu, ipcMain } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const cfg = require('./hotel.json');
const WWW = path.join(__dirname, 'www');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

function createWindow() {
  const win = new BrowserWindow({
    width: cfg.kiosk ? 1280 : 1100, height: cfg.kiosk ? 720 : 820, title: cfg.name, autoHideMenuBar: true, fullscreen: !!cfg.kiosk,
    backgroundColor: '#0E4F43', icon: path.join(__dirname, 'icon.png'), webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  // Screenshots and screen recording show nothing, until the page says the owner is signed in. Every new page starts blocked.
  if (cfg.guard) {
    win.setContentProtection(true);
    win.webContents.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) win.setContentProtection(true); });
    ipcMain.handle('screen-guard', (e, allow) => { if (e.sender === win.webContents && e.senderFrame && e.senderFrame.url.startsWith('app://')) win.setContentProtection(allow !== true); });
  }
  // Links to other sites, phone calls and texts open outside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|tel|sms|mailto):/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); shell.openExternal(url); } });
  // F11 or Esc switches full screen (the TV screen starts full screen)
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (i.key === 'Escape' && cfg.kiosk && win.isFullScreen()) { win.setFullScreen(false); e.preventDefault(); }
  });
  if (cfg.kiosk) win.webContents.on('did-finish-load', () => win.webContents.executeJavaScript("try{navigator.wakeLock&&navigator.wakeLock.request('screen')}catch(e){}", true));
  win.loadURL('app://hotel/' + cfg.start);
  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.normalize(path.join(WWW, p));
    if (!file.startsWith(WWW)) return new Response('Not allowed', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
