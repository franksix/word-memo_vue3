import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  scheduleNotification: (hour: number, minute: number) =>
    ipcRenderer.invoke('notification:schedule', hour, minute),
  cancelNotification: () => ipcRenderer.invoke('notification:cancel'),
  importFile: () => ipcRenderer.invoke('file:import'),
  exportFile: (name: string, content: string) =>
    ipcRenderer.invoke('file:export', name, content),
  getAutoLaunch: () => ipcRenderer.invoke('autolaunch:get'),
  setAutoLaunch: (enabled: boolean) => ipcRenderer.invoke('autolaunch:set', enabled),
  saveImage: (name: string, dataUrl: string) =>
    ipcRenderer.invoke('file:save-image', name, dataUrl),
})
