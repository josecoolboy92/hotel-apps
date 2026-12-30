// The page may only say whether the owner is signed in; screenshots and recording stay blocked otherwise.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('HotelGuard', { set: (allow) => ipcRenderer.invoke('screen-guard', allow === true) });
