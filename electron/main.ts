import { app, BrowserWindow, ipcMain, Notification, dialog, shell } from 'electron'
import { join, basename } from 'path'
import { readFileSync, writeFileSync } from 'fs'

let win: BrowserWindow | null = null
let timer: NodeJS.Timeout | null = null

// 文艺治愈系文案池，和原 Flutter 项目 10 条完全一致
const messages = [
  '今天的光线刚刚好，适合和几个单词打个照面。',
  '留 5 分钟给单词，把今天的浮躁沉淀下来。',
  '睡莲池边，单词们在安静地晒太阳，偶尔也来看看它们吧。',
  '慢慢来，比较快。今天也随便看几个词吧。',
  '微风吹过，不如顺手翻开那本属于你的词书。',
  '不用着急，每天记住一点点就好。',
  '泡一杯茶，花几分钟和单词独处一会儿。',
  '词句在时间里慢慢发酵，今天也来看看它们吧。',
  '给忙碌的生活按个暂停键，和单词说声嗨。',
  '不慌不忙，把今天的几个单词收进脑袋里。',
]

function createWindow() {
  win = new BrowserWindow({
    width: 900,
    height: 680,
    minWidth: 700,
    minHeight: 520,
    title: '记单词',
    webPreferences: {
      preload: join(__dirname, '../preload/preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      // preload 被编译成 ESM(.mjs)。Electron 在 sandbox 模式下不加载 ESM preload，
      // 会导致 window.electronAPI 整个不存在（分享/通知/文件导入导出全靠它）。关掉 sandbox 即可。
      sandbox: false,
    },
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// 每日提醒：每 30 秒检查一次，到点弹系统通知
let lastFiredKey = '' // 记住今天这一分钟弹过了，避免一分钟内重复弹
ipcMain.handle('notification:schedule', (_, hour: number, minute: number) => {
  if (timer) clearInterval(timer)
  lastFiredKey = ''
  const check = () => {
    const now = new Date()
    const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`
    if (now.getHours() === hour && now.getMinutes() === minute && key !== lastFiredKey) {
      lastFiredKey = key
      new Notification({
        title: '记单词',
        body: messages[Math.floor(Math.random() * messages.length)],
      }).show()
    }
  }
  check() // 打开开关时立即检查一次
  timer = setInterval(check, 30_000)
  // 这里不要返回 Notification.isSupported()：开发模式下它可能为 false，
  // 会让前端误以为"设置失败"而打不开开关。排程成功就返回 true。
  return true
})

ipcMain.handle('notification:cancel', () => {
  if (timer) clearInterval(timer)
  return true
})

// 保存分享图片：把页面生成的 PNG（base64）弹窗让用户选位置存下来
ipcMain.handle('file:save-image', async (_, defaultName: string, dataUrl: string) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: defaultName,
    filters: [{ name: 'PNG 图片', extensions: ['png'] }],
  })
  if (canceled || !filePath) return false
  try {
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
    writeFileSync(filePath, Buffer.from(base64, 'base64'))
    shell.showItemInFolder(filePath) // 存完在文件管理器里高亮出来
    return true
  } catch {
    return false
  }
})

// 开机自启动：Mac 上走系统的"登录项"，Windows 上写注册表启动项
ipcMain.handle('autolaunch:get', () => {
  return app.getLoginItemSettings().openAtLogin
})
ipcMain.handle('autolaunch:set', (_, enabled: boolean) => {
  // macOS 打包后需要以应用身份注册；开发模式下也能设置，只是指向的是调试版 Electron
  app.setLoginItemSettings({ openAtLogin: enabled })
  return app.getLoginItemSettings().openAtLogin
})

// 导入：弹系统窗口选 json 文件
ipcMain.handle('file:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  })
  if (canceled) return null
  return { name: basename(filePaths[0]), content: readFileSync(filePaths[0], 'utf-8') }
})

// 导出：弹系统窗口选保存位置
ipcMain.handle('file:export', async (_, name: string, content: string) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: name,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  })
  if (canceled || !filePath) return false
  writeFileSync(filePath, content, 'utf-8')
  return true
})
