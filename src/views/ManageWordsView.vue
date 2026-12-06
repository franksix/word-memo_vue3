<script setup lang="ts">
// 管理词条页：对照原项目 manage_words_page.dart
// 点书名重命名、点词条编辑、右边删除、底部加词、顶部导出 JSON。
import { ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  getWordsByBook,
  addWordToBook,
  updateWord,
  deleteWord,
  updateWordBookName,
} from '../db'
import type { Word } from '../types'

const route = useRoute()
const router = useRouter()
const bookId = route.params.bookId as string

const bookName = ref((route.query.name as string) || '词书')
const words = ref<Word[]>([])
const loading = ref(true)

// 各种弹窗状态
const showRename = ref(false)
const renameInput = ref('')
const showWordDialog = ref(false)
const editingWord = ref<Word | null>(null) // null = 新增，非 null = 编辑
const wordInput = ref('')
const meaningInput = ref('')
const wordError = ref('')
const meaningError = ref('')
const confirmDelete = ref<Word | null>(null)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null
const renameEl = ref<HTMLInputElement | null>(null)
const wordEl = ref<HTMLInputElement | null>(null)

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1500)
}

async function load() {
  loading.value = true
  words.value = await getWordsByBook(bookId)
  loading.value = false
}

// ===== 重命名词书 =====
function openRename() {
  renameInput.value = bookName.value
  showRename.value = true
  nextTick(() => renameEl.value?.focus())
}
async function saveRename() {
  const name = renameInput.value.trim()
  if (!name) return
  await updateWordBookName(bookId, name)
  bookName.value = name
  showRename.value = false
  showToast('已重命名')
}

// ===== 添加 / 编辑词条 =====
function openAdd() {
  editingWord.value = null
  wordInput.value = ''
  meaningInput.value = ''
  wordError.value = ''
  meaningError.value = ''
  showWordDialog.value = true
  nextTick(() => wordEl.value?.focus())
}
function openEdit(word: Word) {
  editingWord.value = word
  wordInput.value = word.word
  meaningInput.value = word.meaning
  wordError.value = ''
  meaningError.value = ''
  showWordDialog.value = true
  nextTick(() => wordEl.value?.focus())
}
async function saveWord() {
  wordError.value = wordInput.value.trim() ? '' : '请输入单词'
  meaningError.value = meaningInput.value.trim() ? '' : '请输入释义'
  if (wordError.value || meaningError.value) return

  const w = wordInput.value.trim()
  const m = meaningInput.value.trim()
  if (editingWord.value) {
    await updateWord(editingWord.value.id, w, m)
  } else {
    await addWordToBook(bookId, w, m)
  }
  showWordDialog.value = false
  showToast('已保存')
  await load()
}

// ===== 删除词条 =====
async function doDeleteWord() {
  const word = confirmDelete.value
  if (!word) return
  await deleteWord(word.id)
  confirmDelete.value = null
  showToast('已删除')
  await load()
}

// ===== 导出 JSON =====
function exportJson() {
  if (words.value.length === 0) {
    showToast('词书为空')
    return
  }
  const data = words.value.map((w) => ({ word: w.word, meaning: w.meaning }))
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safeName = bookName.value.replace(/[/\\:*?"<>|]/g, '_').trim() || '词书'
  a.href = url
  a.download = `${safeName}.json`
  a.click()
  URL.revokeObjectURL(url)
  showToast('已导出')
}

onMounted(load)
</script>

<template>
  <div class="page">
    <header class="appbar">
      <button class="icon-btn" title="返回" @click="router.back()">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <h1 class="book-title" @click="openRename">{{ bookName || '词书' }}</h1>
      <button class="icon-btn" title="导出为 JSON" @click="exportJson">
        <span class="material-symbols-outlined">file_upload</span>
      </button>
    </header>

    <main class="list">
      <div v-if="loading" class="center-msg">加载中…</div>
      <template v-else>
        <div v-for="word in words" :key="word.id" class="word-card" @click="openEdit(word)">
          <div class="word-text">
            <div class="word-name">{{ word.word }}</div>
            <div class="word-meaning">{{ word.meaning }}</div>
          </div>
          <button class="del-btn" title="删除" @click.stop="confirmDelete = word">
            <span class="material-symbols-outlined">delete</span>
          </button>
        </div>
        <div v-if="words.length === 0" class="center-msg">还没有词条，点下面按钮添加</div>
        <div v-else class="count">共 {{ words.length }} 个单词</div>
      </template>
    </main>

    <!-- 底部添加 -->
    <div class="bottom-bar">
      <button class="add-btn" @click="openAdd"><span class="material-symbols-outlined">add</span></button>
    </div>

    <!-- 重命名弹窗 -->
    <div v-if="showRename" class="overlay" @click.self="showRename = false">
      <div class="dialog">
        <div class="dialog-title">修改词书名</div>
        <div class="field">
          <span class="material-symbols-outlined">book</span>
          <input ref="renameEl" v-model="renameInput" type="text" @keyup.enter="saveRename" />
        </div>
        <div class="dialog-actions">
          <button class="ghost-btn" @click="showRename = false">取消</button>
          <button class="primary-btn" @click="saveRename">保存</button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑词条弹窗 -->
    <div v-if="showWordDialog" class="overlay" @click.self="showWordDialog = false">
      <div class="dialog">
        <div class="dialog-title">{{ editingWord ? '编辑词条' : '添加词条' }}</div>
        <div class="field">
          <span class="material-symbols-outlined">abc</span>
          <input ref="wordEl" v-model="wordInput" type="text" placeholder="单词" />
        </div>
        <div v-if="wordError" class="err">{{ wordError }}</div>
        <div class="field" style="margin-top: 12px">
          <span class="material-symbols-outlined">translate</span>
          <input v-model="meaningInput" type="text" placeholder="释义" @keyup.enter="saveWord" />
        </div>
        <div v-if="meaningError" class="err">{{ meaningError }}</div>
        <div class="dialog-actions">
          <button class="ghost-btn" @click="showWordDialog = false">取消</button>
          <button class="primary-btn" @click="saveWord">保存</button>
        </div>
      </div>
    </div>

    <!-- 删除词条确认 -->
    <div v-if="confirmDelete" class="overlay" @click.self="confirmDelete = null">
      <div class="dialog">
        <div class="dialog-title">删除「{{ confirmDelete.word }}」？</div>
        <div class="dialog-actions">
          <button class="ghost-btn" @click="confirmDelete = null">取消</button>
          <button class="danger-btn" @click="doDeleteWord">删除</button>
        </div>
      </div>
    </div>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; min-height: 100vh; background: var(--surface); }
.appbar {
  display: flex; align-items: center; gap: 8px; height: 56px;
  padding: 0 12px; border-bottom: 1px solid var(--outline); flex-shrink: 0;
}
.book-title { flex: 1; font-size: 17px; font-weight: 600; color: var(--on-surface); cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.icon-btn, .del-btn {
  border: none; background: transparent; color: var(--primary);
  border-radius: 50%; width: 40px; height: 40px; display: grid; place-items: center;
}
.icon-btn:hover, .del-btn:hover { background: var(--surface-container); }
.del-btn { color: var(--error); }
.list { flex: 1; overflow-y: auto; padding: 16px; max-width: 720px; width: 100%; margin: 0 auto; }
.center-msg { text-align: center; color: var(--on-surface-variant); padding: 60px 0; }
.word-card {
  display: flex; align-items: center; gap: 12px; padding: 12px 12px 12px 16px;
  background: var(--surface); border: 1px solid var(--outline);
  border-radius: 12px; margin-bottom: 8px; cursor: pointer;
}
.word-card:hover { background: var(--surface-container); }
.word-text { flex: 1; min-width: 0; }
.word-name { font-size: 15px; font-weight: 500; color: var(--on-surface); }
.word-meaning { font-size: 13px; color: var(--on-surface-variant); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.count { text-align: center; color: var(--on-surface-variant); font-size: 13px; padding: 24px 0 32px; }
.bottom-bar { flex-shrink: 0; padding: 8px 16px 16px; border-top: 1px solid var(--outline); }
.add-btn { width: 100%; height: 52px; border: none; border-radius: 16px; background: var(--primary); color: var(--on-primary); display: grid; place-items: center; }
.add-btn .material-symbols-outlined { font-size: 28px; }

.overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: grid; place-items: center; z-index: 60; }
.dialog { background: var(--surface); border-radius: 20px; padding: 24px; width: min(360px, 88vw); }
.dialog-title { font-size: 16px; font-weight: 600; color: var(--on-surface); margin-bottom: 20px; text-align: center; }
.field { display: flex; align-items: center; gap: 10px; background: var(--surface-container); border: 1px solid var(--outline); border-radius: 12px; padding: 0 14px; height: 48px; }
.field .material-symbols-outlined { font-size: 20px; color: var(--on-surface-variant); }
.field input { flex: 1; border: none; outline: none; background: transparent; color: var(--on-surface); font-size: 15px; font-family: inherit; min-width: 0; }
.err { color: var(--error); font-size: 12px; margin-top: 4px; padding-left: 4px; }
.dialog-actions { display: flex; gap: 12px; margin-top: 24px; }
.dialog-actions button { flex: 1; padding: 12px; border: none; border-radius: 14px; font-size: 14px; }
.ghost-btn { background: var(--surface-container); color: var(--on-surface); }
.primary-btn { background: var(--primary); color: var(--on-primary); }
.danger-btn { background: var(--error); color: var(--on-error); }
.toast { position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); background: var(--secondary-container); color: var(--on-secondary-container); padding: 10px 20px; border-radius: 20px; font-size: 13px; z-index: 70; }
</style>
