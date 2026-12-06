<script setup lang="ts">
// 首页：词书列表。对照原项目 home_page.dart 的主干功能。
// 点击词书 → 弹模式选择 → 进入练习；右上角菜单添加词书；每行可管理/删除。
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  getWordBooksWithCount,
  getWordsByBook,
  deleteWordBook,
  replaceCloudBook,
} from '../db'
import {
  setCurrentBookId,
  clearCurrentBookId,
  removeCloudUrlByBookId,
  getCloudUrlByBookId,
  setCloudUrlByBookId,
} from '../services/settings'
import { fetchFromUrl } from '../services/importService'
import { useThemeStore } from '../stores/theme'
import ModeSelectSheet from '../components/ModeSelectSheet.vue'
import SettingsSheet from '../components/SettingsSheet.vue'
import type { WordBookWithCount, Word } from '../types'

const router = useRouter()
const theme = useThemeStore()

const books = ref<WordBookWithCount[]>([])
const loading = ref(true)
const menuOpen = ref(false)
const confirmBook = ref<WordBookWithCount | null>(null)
const settingsOpen = ref(false)
// 模式选择面板：pendingBook 是要练习的词书，sampleWord 用它第一个词做示例
const pendingBook = ref<WordBookWithCount | null>(null)
const sampleWord = ref<Word | null>(null)
const syncingId = ref('') // 正在同步的词书 id，用来转圈
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1800)
}

async function load() {
  loading.value = true
  try {
    books.value = await getWordBooksWithCount()
    // 记住当前词书：有就沿用，没有就默认第一本
    const saved = books.value.find((b) => b.id === localStorage.getItem('current_word_book_id'))
    if (saved) setCurrentBookId(saved.id)
    else if (books.value.length) setCurrentBookId(books.value[0].id)
    else clearCurrentBookId()
  } finally {
    loading.value = false
  }
}

// 点词书：先看有没有词，再弹模式选择
async function onBookTap(book: WordBookWithCount) {
  const words = await getWordsByBook(book.id)
  if (words.length === 0) {
    showToast('词书为空，先去添加词条')
    return
  }
  setCurrentBookId(book.id)
  // 弹出漂亮的模式选择面板，用第一个词做示例
  pendingBook.value = book
  sampleWord.value = words[0]
}

// 选好模式后进练习页
function onModeSelect(mode: 'wordToMeaning' | 'meaningToWord') {
  const book = pendingBook.value
  if (!book) return
  pendingBook.value = null
  sampleWord.value = null
  router.push({ name: 'practice', params: { bookId: book.id }, query: { mode } })
}

function addNew(type: 'manual' | 'local' | 'cloud' | 'recommended') {
  menuOpen.value = false
  if (type === 'manual') router.push('/create')
  else if (type === 'local') router.push('/import')
  else if (type === 'cloud') router.push('/cloud')
  else if (type === 'recommended') router.push('/recommended')
}

// 同步云端词书：重新下载链接内容，替换整本书的数据
async function syncCloudBook(book: WordBookWithCount) {
  const url = getCloudUrlByBookId(book.id)
  if (!url) {
    showToast('这本书没有绑定云端链接')
    return
  }
  syncingId.value = book.id
  try {
    const result = await fetchFromUrl(url)
    if (result.error || !result.words) {
      showToast('同步失败：' + (result.error ?? '未知错误'))
      return
    }
    const newId = await replaceCloudBook(book.id, book.name, result.words)
    removeCloudUrlByBookId(book.id)
    setCloudUrlByBookId(newId, url)
    showToast(`已同步 ${result.words.length} 个单词`)
    await load()
  } catch {
    showToast('同步失败，请重试')
  } finally {
    syncingId.value = ''
  }
}

function goManage(book: WordBookWithCount) {
  router.push({
    name: 'manage',
    params: { bookId: book.id },
    query: { name: book.name },
  })
}

async function doDelete() {
  const book = confirmBook.value
  if (!book) return
  await deleteWordBook(book.id)
  if (localStorage.getItem('current_word_book_id') === book.id) clearCurrentBookId()
  if (book.source === 'cloud') removeCloudUrlByBookId(book.id)
  confirmBook.value = null
  showToast('已删除')
  await load()
}

onMounted(load)
</script>

<template>
  <div class="home">
    <!-- 顶部标题栏 -->
    <header class="appbar">
      <button class="icon-btn" title="设置" @click="settingsOpen = true">
        <span class="material-symbols-outlined">tune</span>
      </button>
      <h1>记单词</h1>
      <div class="add-wrap">
        <button class="icon-btn" title="添加词书" @click="menuOpen = !menuOpen">
          <span class="material-symbols-outlined">add_circle</span>
        </button>
        <div v-if="menuOpen" class="menu" @click.stop>
          <button @click="addNew('manual')"><span class="material-symbols-outlined">edit_note</span>创建</button>
          <button @click="addNew('local')"><span class="material-symbols-outlined">file_open</span>本地</button>
          <button @click="addNew('cloud')"><span class="material-symbols-outlined">cloud_download</span>云端</button>
          <button @click="addNew('recommended')"><span class="material-symbols-outlined">auto_awesome</span>推荐</button>
        </div>
      </div>
    </header>

    <!-- 内容区 -->
    <main class="content">
      <div v-if="loading" class="center-msg">加载中…</div>

      <div v-else-if="books.length === 0" class="empty">
        <div class="empty-text">还没有词书</div>
        <button class="primary-btn" @click="addNew('manual')">创建第一本词书</button>
      </div>

      <div v-else class="book-list">
        <div v-for="book in books" :key="book.id" class="book-card" @click="onBookTap(book)">
          <div class="book-main">
            <span v-if="book.source === 'cloud'" class="material-symbols-outlined cloud-icon">cloud</span>
            <span class="book-name">{{ book.name }}</span>
          </div>
          <div class="book-count">{{ book.wordCount }} 词</div>
          <button
            v-if="book.source === 'cloud'"
            class="row-btn"
            :class="{ spinning: syncingId === book.id }"
            title="从云端同步最新数据"
            @click.stop="syncCloudBook(book)"
          >
            <span class="material-symbols-outlined">sync</span>
          </button>
          <button class="row-btn" title="管理词条" @click.stop="goManage(book)">
            <span class="material-symbols-outlined">edit</span>
          </button>
          <button class="row-btn danger" title="删除词书" @click.stop="confirmBook = book">
            <span class="material-symbols-outlined">delete</span>
          </button>
        </div>
      </div>
    </main>

    <!-- 删除确认弹窗 -->
    <div v-if="confirmBook" class="overlay" @click.self="confirmBook = null">
      <div class="dialog">
        <div class="dialog-title">删除「{{ confirmBook.name }}」？</div>
        <div class="dialog-actions">
          <button class="ghost-btn" @click="confirmBook = null">取消</button>
          <button class="danger-btn" @click="doDelete">删除</button>
        </div>
      </div>
    </div>

    <!-- 模式选择面板 -->
    <ModeSelectSheet
      v-if="pendingBook && sampleWord"
      :sample="sampleWord"
      @select="onModeSelect"
      @close="pendingBook = null; sampleWord = null"
    />

    <!-- 设置面板 -->
    <SettingsSheet
      v-if="settingsOpen"
      @close="settingsOpen = false"
      @help="router.push('/help')"
    />

    <!-- 轻提示 -->
    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
  background: var(--surface);
}
.appbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 12px;
  background: var(--surface);
  border-bottom: 1px solid var(--outline);
}
.appbar h1 {
  flex: 1;
  font-size: 18px;
  font-weight: 600;
  color: var(--on-surface);
}
.icon-btn,
.row-btn {
  border: none;
  background: transparent;
  color: var(--primary);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
}
.icon-btn:hover,
.row-btn:hover {
  background: var(--surface-container);
}
.row-btn.danger {
  color: var(--error);
}
.row-btn.spinning .material-symbols-outlined {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.add-wrap {
  position: relative;
}
.menu {
  position: absolute;
  top: 44px;
  right: 0;
  z-index: 20;
  background: var(--surface);
  border: 1px solid var(--outline);
  border-radius: 12px;
  padding: 6px;
  min-width: 150px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}
.menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--on-surface);
  font-size: 14px;
  text-align: left;
}
.menu button:hover {
  background: var(--surface-container);
}
.menu .material-symbols-outlined {
  font-size: 20px;
  color: var(--on-surface-variant);
}
.content {
  max-width: 720px;
  margin: 0 auto;
  padding: 16px 16px 40px;
}
.center-msg {
  text-align: center;
  color: var(--on-surface-variant);
  padding: 80px 0;
}
.empty {
  text-align: center;
  padding: 120px 20px;
}
.empty-text {
  color: var(--on-surface-variant);
  letter-spacing: 2px;
  font-size: 16px;
  margin-bottom: 28px;
}
.primary-btn {
  background: var(--primary);
  color: var(--on-primary);
  border: none;
  border-radius: 24px;
  padding: 10px 24px;
  font-size: 14px;
}
.book-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.book-card {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 56px;
  padding: 8px 8px 8px 16px;
  border: 1px solid var(--outline);
  border-radius: 12px;
  cursor: pointer;
  transition: background 0.15s;
}
.book-card:hover {
  background: var(--surface-container);
}
.book-main {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.cloud-icon {
  font-size: 18px;
  color: var(--primary);
}
.book-name {
  font-size: 16px;
  font-weight: 500;
  color: var(--on-surface);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.book-count {
  font-size: 13px;
  color: var(--on-surface-variant);
  margin-right: 8px;
  white-space: nowrap;
}
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: grid;
  place-items: center;
  z-index: 50;
}
.dialog {
  background: var(--surface);
  border-radius: 20px;
  padding: 24px;
  width: min(320px, 86vw);
  text-align: center;
}
.dialog-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--on-surface);
  margin-bottom: 28px;
}
.dialog-actions {
  display: flex;
  gap: 12px;
}
.dialog-actions button {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 14px;
  font-size: 14px;
}
.ghost-btn {
  background: var(--surface-container);
  color: var(--on-secondary-container);
}
.danger-btn {
  background: var(--error);
  color: var(--on-error);
}
.toast {
  position: fixed;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--secondary-container);
  color: var(--on-secondary-container);
  padding: 10px 20px;
  border-radius: 20px;
  font-size: 13px;
  z-index: 60;
}
</style>
