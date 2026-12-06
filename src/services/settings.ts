// 设置项：用浏览器自带的 localStorage 保存一些小信息。
// 对应原 Flutter 项目的 settings_service.dart（那边用的是 SharedPreferences）。
// 这些设置关掉软件再打开还在，不会丢。

// 每个设置项的名字，和原项目保持一致
const KEYS = {
  currentBook: 'current_word_book_id',
  themeMode: 'theme_mode', // 深浅模式：system / light / dark
  themeStyle: 'theme_style', // 配色风格，默认 monet
  notificationEnabled: 'notification_enabled',
  notificationHour: 'notification_hour',
  notificationMinute: 'notification_minute',
  cloudBookMap: 'cloud_book_map', // 云端词书的链接，格式 {词书ID: 网址}
  hasEverAddedBook: 'has_ever_added_book',
  firstOpenTime: 'first_open_time',
  recommendedClosed: 'recommended_closed',
} as const

// 读字符串
function getString(key: string, fallback = ''): string {
  return localStorage.getItem(key) ?? fallback
}

// 写字符串
function setString(key: string, value: string): void {
  localStorage.setItem(key, value)
}

// 读数字
function getNumber(key: string, fallback: number): number {
  const raw = localStorage.getItem(key)
  if (raw === null) return fallback
  const n = Number(raw)
  return Number.isNaN(n) ? fallback : n
}

// ===== 当前正在用的词书 =====
export function getCurrentBookId(): string | null {
  return localStorage.getItem(KEYS.currentBook)
}
export function setCurrentBookId(id: string): void {
  setString(KEYS.currentBook, id)
}
export function clearCurrentBookId(): void {
  localStorage.removeItem(KEYS.currentBook)
}

// ===== 主题 =====
export function getThemeMode(): string {
  return getString(KEYS.themeMode, 'system')
}
export function setThemeMode(mode: string): void {
  setString(KEYS.themeMode, mode)
}
export function getThemeStyle(): string {
  return getString(KEYS.themeStyle, 'monet')
}
export function setThemeStyle(style: string): void {
  setString(KEYS.themeStyle, style)
}

// ===== 每日提醒 =====
export function getNotificationEnabled(): boolean {
  return localStorage.getItem(KEYS.notificationEnabled) === 'true'
}
export function setNotificationEnabled(enabled: boolean): void {
  setString(KEYS.notificationEnabled, String(enabled))
}
export function getNotificationHour(): number {
  return getNumber(KEYS.notificationHour, 20)
}
export function setNotificationHour(hour: number): void {
  setString(KEYS.notificationHour, String(hour))
}
export function getNotificationMinute(): number {
  return getNumber(KEYS.notificationMinute, 0)
}
export function setNotificationMinute(minute: number): void {
  setString(KEYS.notificationMinute, String(minute))
}

// ===== 云端词书链接：一本词书对应一个网址 =====
export function getCloudBookMap(): Record<string, string> {
  const raw = localStorage.getItem(KEYS.cloudBookMap)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}
export function getCloudUrlByBookId(bookId: string): string | undefined {
  return getCloudBookMap()[bookId]
}
export function setCloudUrlByBookId(bookId: string, url: string): void {
  const map = getCloudBookMap()
  map[bookId] = url
  setString(KEYS.cloudBookMap, JSON.stringify(map))
}
export function removeCloudUrlByBookId(bookId: string): void {
  const map = getCloudBookMap()
  delete map[bookId]
  setString(KEYS.cloudBookMap, JSON.stringify(map))
}

// ===== "为你推荐"的展示控制 =====
export function getHasEverAddedBook(): boolean {
  return localStorage.getItem(KEYS.hasEverAddedBook) === 'true'
}
export function setHasEverAddedBook(): void {
  setString(KEYS.hasEverAddedBook, 'true')
}
export function getFirstOpenTime(): number {
  let ms = localStorage.getItem(KEYS.firstOpenTime)
  if (ms === null) {
    ms = String(Date.now())
    setString(KEYS.firstOpenTime, ms)
  }
  return Number(ms)
}
export function getRecommendedClosed(): boolean {
  return localStorage.getItem(KEYS.recommendedClosed) === 'true'
}
export function setRecommendedClosed(): void {
  setString(KEYS.recommendedClosed, 'true')
}
