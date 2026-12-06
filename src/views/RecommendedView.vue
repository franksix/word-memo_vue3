<script setup lang="ts">
// 推荐词书页：远端清单（ books.json）+ 本地缓存 + 兜底，点添加即下载绑定。
// 对照原项目 recommended_book_service.dart + home_page.dart 的推荐区。
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { insertImportedBook } from '../db'
import { fetchFromUrl } from '../services/importService'
import { setCloudUrlByBookId } from '../services/settings'

interface RecommendedBook {
  name: string
  description: string
  wordCount: number
  url: string
}

// 兜底清单：首次安装 + 没网时用，和原项目一致
const fallbackList: RecommendedBook[] = [
  { name: '四级词汇 1', description: '英语四级考试词汇，A 部分', wordCount: 268, url: 'https://raw.gitcode.com/frank_mia/wordbook/raw/master/a.json' },
  { name: '四级词汇 2', description: '英语四级考试词汇，B 部分', wordCount: 167, url: 'https://raw.gitcode.com/frank_mia/wordbook/raw/master/b.json' },
  { name: '四级词汇 3', description: '英语四级考试词汇，C 部分', wordCount: 402, url: 'https://raw.gitcode.com/frank_mia/wordbook/raw/master/c.json' },
]
const MANIFEST_URL = 'https://raw.gitcode.com/frank_mia/wordbook/raw/master/books.json'
const CACHE_KEY = 'recommended_books_cache'

const router = useRouter()
const books = ref<RecommendedBook[]>(fallbackList)
const loadingUrls = ref<Set<string>>(new Set())
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2200)
}

function parseManifest(raw: string): RecommendedBook[] | null {
  try {
    const data = JSON.parse(raw) as unknown
    if (!Array.isArray(data)) return null
    const result: RecommendedBook[] = []
    for (const item of data) {
      if (typeof item !== 'object' || item === null) continue
      const o = item as Record<string, unknown>
      if (typeof o.name !== 'string' || typeof o.description !== 'string' || typeof o.url !== 'string') continue
      if (!o.name || !o.url) continue
      result.push({
        name: o.name,
        description: o.description,
        url: o.url,
        wordCount: typeof o.wordCount === 'number' ? o.wordCount : 0,
      })
    }
    return result.length ? result : null
  } catch {
    return null
  }
}

// 先读缓存秒显，再去远端拉最新
async function load() {
  const cachedRaw = localStorage.getItem(CACHE_KEY)
  if (cachedRaw) {
    const cached = parseManifest(cachedRaw)
    if (cached) books.value = cached
  }
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15_000)
    const res = await fetch(MANIFEST_URL, { signal: controller.signal })
    clearTimeout(timeout)
    if (!res.ok) return
    const raw = await res.text()
    const remote = parseManifest(raw)
    if (remote) {
      books.value = remote
      localStorage.setItem(CACHE_KEY, raw) // 写缓存
    }
  } catch {
    // 断网就用兜底/缓存，静默
  }
}

async function add(book: RecommendedBook) {
  if (loadingUrls.value.has(book.url)) return
  loadingUrls.value.add(book.url)
  try {
    const result = await fetchFromUrl(book.url)
    if (result.error || !result.words) {
      showToast('添加失败：' + (result.error ?? '未知错误'))
      return
    }
    const newId = await insertImportedBook(book.name, 'cloud', result.words)
    await setCloudUrlByBookId(newId, book.url)
    showToast(`已添加 ${result.words.length} 个单词`)
    setTimeout(() => router.push('/'), 600)
  } catch {
    showToast('添加失败，请重试')
  } finally {
    loadingUrls.value.delete(book.url)
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <header class="appbar">
      <button class="icon-btn" title="返回" @click="router.push('/')">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <h1>推荐词书</h1>
    </header>

    <main class="content">
      <p class="intro">精选词书，点右下角即可添加到你的书架。</p>
      <div class="card" v-for="book in books" :key="book.url">
        <div class="info">
          <div class="name">{{ book.name }}</div>
          <div class="desc">{{ book.description }}</div>
          <div class="count">{{ book.wordCount }} 词</div>
        </div>
        <button class="add-btn" :disabled="loadingUrls.has(book.url)" @click="add(book)">
          <span v-if="loadingUrls.has(book.url)" class="material-symbols-outlined spinning">progress_activity</span>
          <span v-else class="material-symbols-outlined">add</span>
        </button>
      </div>
      <p class="offline-hint">没有网络时会显示上次缓存或内置清单</p>
    </main>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.page { min-height: 100vh; background: var(--surface); }
.appbar { display: flex; align-items: center; gap: 8px; height: 56px; padding: 0 12px; border-bottom: 1px solid var(--outline); }
.appbar h1 { flex: 1; font-size: 18px; font-weight: 600; color: var(--on-surface); }
.icon-btn { border: none; background: transparent; color: var(--primary); border-radius: 50%; width: 40px; height: 40px; display: grid; place-items: center; }
.content { max-width: 640px; margin: 0 auto; padding: 24px 16px 40px; }
.intro { color: var(--on-surface-variant); font-size: 14px; padding: 0 8px 16px; }
.card { display: flex; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--outline); border-radius: 14px; margin-bottom: 12px; }
.info { flex: 1; min-width: 0; }
.name { font-size: 16px; font-weight: 600; color: var(--on-surface); }
.desc { font-size: 13px; color: var(--on-surface-variant); margin-top: 4px; }
.count { font-size: 12px; color: var(--primary); margin-top: 8px; }
.add-btn { width: 44px; height: 44px; border: none; border-radius: 50%; background: var(--primary-container); color: var(--on-primary-container); display: grid; place-items: center; }
.add-btn:disabled { opacity: 0.6; }
.offline-hint { text-align: center; font-size: 12px; color: var(--on-surface-variant); opacity: 0.7; margin-top: 24px; }
.spinning { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.toast { position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); background: var(--secondary-container); color: var(--on-secondary-container); padding: 10px 20px; border-radius: 20px; font-size: 13px; z-index: 60; max-width: 86vw; }
</style>
