// 主进程通过预加载脚本暴露给页面的能力，这里声明类型，页面里用 window.electronAPI 就有提示了。
export interface ElectronAPI {
  scheduleNotification: (hour: number, minute: number) => Promise<boolean>
  cancelNotification: () => Promise<boolean>
  importFile: () => Promise<{ name: string; content: string } | null>
  exportFile: (name: string, content: string) => Promise<boolean>
  getAutoLaunch: () => Promise<boolean>
  setAutoLaunch: (enabled: boolean) => Promise<boolean>
  saveImage: (name: string, dataUrl: string) => Promise<boolean>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
