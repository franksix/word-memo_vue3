// 词书 JSON 解析：本地导入和云端下载共用同一套规则。
// 对照原项目 import_service.dart。JSON 格式：[{ "word": "...", "meaning": "..." }]
import type { ImportWord } from '../types'

export interface ParseResult {
  bookName: string // 从文件名推断出的词书名
  words: ImportWord[]
  skipped: number // 跳过的无效条目数
  error: string | null
}

// 取文件名里的最后一段（去掉路径）
function baseName(name: string): string {
  const i = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'))
  return i >= 0 ? name.slice(i + 1) : name
}

// 取扩展名（小写）
function extension(name: string): string {
  const dot = name.lastIndexOf('.')
  if (dot < 0 || dot === name.length - 1) return ''
  return name.slice(dot + 1).toLowerCase()
}

// 从文件名推断词书名（去掉 .json 后缀）
function bookNameFromFile(name: string): string {
  const base = baseName(name)
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  return stem.trim() || '导入词书'
}

// 从一段 JSON 文本里挑出有效词条
export function parseWords(content: string): { words: ImportWord[]; skipped: number } {
  // 去掉 UTF-8 BOM 头
  const text = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content
  const decoded = JSON.parse(text) as unknown
  if (!Array.isArray(decoded)) throw new Error('JSON 顶层必须是数组')

  const words: ImportWord[] = []
  let skipped = 0
  for (const item of decoded) {
    if (typeof item !== 'object' || item === null) {
      skipped++
      continue
    }
    const obj = item as Record<string, unknown>
    const w = obj.word
    const m = obj.meaning
    if (typeof w !== 'string' || typeof m !== 'string') {
      skipped++
      continue
    }
    const word = w.trim()
    const meaning = m.trim()
    if (!word || !meaning) {
      skipped++
      continue
    }
    words.push({ word, meaning })
  }
  return { words, skipped }
}

// 解析本地文件（对照 ImportService.parse）
export function parseLocalFile(fileName: string, content: string): ParseResult {
  const safe = baseName(fileName)
  const name = bookNameFromFile(safe)

  if (extension(safe) !== 'json') {
    return { bookName: name, words: [], skipped: 0, error: '不支持的文件类型，仅支持 .json' }
  }

  try {
    const { words, skipped } = parseWords(content)
    if (words.length === 0) {
      return { bookName: name, words: [], skipped, error: '没有可导入的有效词条' }
    }
    return { bookName: name, words, skipped, error: null }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return {
      bookName: name,
      words: [],
      skipped: 0,
      error: msg.includes('JSON') ? `JSON 格式错误：${msg}` : '解析失败：' + msg,
    }
  }
}

// 从链接下载并解析（对照 ImportService.fetchFromUrl）
// 15 秒超时，和原项目一致。
export async function fetchFromUrl(url: string): Promise<{ words: ImportWord[] | null; error: string | null }> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) return { words: null, error: `请求失败：${response.status}` }
    const content = await response.text()
    const { words } = parseWords(content)
    if (words.length === 0) return { words: null, error: '没有可导入的有效词条' }
    return { words, error: null }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('abort') || msg.includes('Abort')) return { words: null, error: '连接超时，请检查网络' }
    return { words: null, error: '网络连接失败，请检查网络或链接' }
  } finally {
    clearTimeout(timeout)
  }
}

// 从 URL 里提取词书名（对照 CloudGuidePage._bookNameFromUrl）
export function bookNameFromUrl(url: string): string {
  let clean = url
  const q = clean.indexOf('?')
  if (q >= 0) clean = clean.slice(0, q)
  const h = clean.indexOf('#')
  if (h >= 0) clean = clean.slice(0, h)
  while (clean.endsWith('/')) clean = clean.slice(0, -1)
  const slash = clean.lastIndexOf('/')
  let name = slash >= 0 ? clean.slice(slash + 1) : clean
  if (name.toLowerCase().endsWith('.json')) name = name.slice(0, -5)
  return name.trim()
}
