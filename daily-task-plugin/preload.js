const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getTasks: (date) => ipcRenderer.invoke('get-tasks', date),
  saveTasks: (date, tasks) => ipcRenderer.invoke('save-tasks', date, tasks),
  getAllDates: () => ipcRenderer.invoke('get-all-dates')
});