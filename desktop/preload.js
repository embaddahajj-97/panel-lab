// Gives Panel Lab pages a real print preview inside the desktop app
const { contextBridge, ipcRenderer, webFrame } = require('electron');
contextBridge.exposeInMainWorld('panelDesktop', { print: () => ipcRenderer.invoke('pl-print'), version: '1.0.1' });
webFrame.executeJavaScript("window.print=function(){window.panelDesktop.print()};window.__plDesktop=true;");
