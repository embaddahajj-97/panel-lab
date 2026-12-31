// Panel Lab desktop app: opens the online app (always the newest version, works offline after the first start)
// and falls back to the copy bundled in the installer when there is no connection.
const { app, BrowserWindow, shell, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const ONLINE = 'https://embaddahajj-97.github.io/panel-lab/';
const HOST = 'embaddahajj-97.github.io';

function create() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    title: 'Panel Lab', backgroundColor: '#0b1220',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: false, preload: path.join(__dirname, 'preload.js') }
  });
  win.maximize();
  let fellBack = false;
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => {
    if (!isMain || fellBack || code === -3) return;
    fellBack = true;
    win.loadFile(path.join(__dirname, 'app', 'index.html'));
  });
  // Panel Lab pages open inside the app; other websites open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    try { const u = new URL(url); if (u.hostname === HOST || u.protocol === 'file:' || u.protocol === 'blob:' || u.protocol === 'about:') return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { contextIsolation: true, sandbox: false, preload: path.join(__dirname, 'preload.js') } } }; } catch (e) {}
    shell.openExternal(url); return { action: 'deny' };
  });
  win.loadURL(ONLINE);
}

// Print: make a PDF of the page and show it in a preview window (zoom, pages, then Print or Save)
ipcMain.handle('pl-print', async (e) => {
  const pdf = await e.sender.printToPDF({ printBackground: true, preferCSSPageSize: true, landscape: true });
  const file = path.join(os.tmpdir(), 'Panel-Lab-print-' + Date.now() + '.pdf');
  fs.writeFileSync(file, pdf);
  const pv = new BrowserWindow({ width: 1200, height: 860, title: 'Panel Lab - Print preview', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { plugins: true } });
  pv.loadURL('file:///' + file.replace(/\\/g, '/'));
  return true;
});

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'File', submenu: [{ role: 'reload', label: 'Reload' }, { type: 'separator' }, { role: 'quit', label: 'Exit' }] },
  { label: 'View', submenu: [{ role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
  { label: 'Help', submenu: [{ label: 'Open Panel Lab website', click: () => shell.openExternal(ONLINE) }] }
]));

app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
