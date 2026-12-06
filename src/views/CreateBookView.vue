<script setup lang="ts">
// 创建词书页：对照原项目 create_book_page.dart
// 填书名 + 一条条添加词条（单词、释义），保存后回到首页。
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { insertImportedBook } from '../db'
import type { ImportWord } from '../types'

const router = useRouter()

const name = ref('')
// 每条词条给个唯一 id，方便增删时 Vue 正确识别
let seq = 0
const entries = ref<{ id: number; word: string; meaning: string }[]>([newEntry()])

function newEntry() {
  return { id: ++seq, word: '', meaning: '' }
}
function addEntry() {
  entries.value.push(newEntry())
}
function removeEntry(index: number) {
  if (entries.value.length <= 1) return
  entries.value.splice(index, 1)
}

const saving = ref(false)
const error = ref('')

async function save() {
  error.value = ''
  const bookName = name.value.trim()
  if (!bookName) {
    error.value = '请输入词书名称'
    return
  }
  // 只保留单词和释义都填了的词条
  const words: ImportWord[] = entries.value
    .filter((e) => e.word.trim() && e.meaning.trim())
    .map((e) => ({ word: e.word.trim(), meaning: e.meaning.trim() }))

  if (words.length === 0) {
    error.value = '至少填写一条完整的词条'
    return
  }

  saving.value = true
  try {
    await insertImportedBook(bookName, 'manual', words)
    router.back()
  } catch (e) {
    error.value = `保存失败：${e}`
    saving.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="appbar">
      <button class="icon-btn" title="返回" @click="router.back()">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <h1>创建词书</h1>
      <span class="spacer"></span>
    </header>

    <div class="scroll">
      <!-- 书名 -->
      <label class="field">
        <span class="material-symbols-outlined field-icon">book</span>
        <input v-model="name" type="text" placeholder="词书名称" :disabled="saving" />
      </label>

      <!-- 词条数量 -->
      <div class="count-row">
        <span class="material-symbols-outlined">format_list_bulleted</span>
        <span>{{ entries.length }}</span>
      </div>

      <!-- 词条列表 -->
      <div v-for="(entry, i) in entries" :key="entry.id" class="entry">
        <div class="num">{{ i + 1 }}</div>
        <div class="entry-fields">
          <label class="field dense">
            <span class="material-symbols-outlined field-icon">abc</span>
            <input v-model="entry.word" type="text" placeholder="单词" :disabled="saving" />
          </label>
          <label class="field dense">
            <span class="material-symbols-outlined field-icon">translate</span>
            <input v-model="entry.meaning" type="text" placeholder="释义" :disabled="saving" />
          </label>
        </div>
        <button
          v-if="entries.length > 1"
          class="del-btn"
          title="删除这条"
          :disabled="saving"
          @click="removeEntry(i)"
        >
          <span class="material-symbols-outlined">delete</span>
        </button>
        <div v-else class="del-placeholder"></div>
      </div>

      <!-- 添加词条 -->
      <button class="add-btn" :disabled="saving" @click="addEntry">
        <span class="material-symbols-outlined">add</span> 添加词条
      </button>

      <!-- 错误提示 -->
      <div v-if="error" class="error-box">
        <span class="material-symbols-outlined">error</span>
        <span>{{ error }}</span>
      </div>
    </div>

    <!-- 底部保存 -->
    <div class="bottom-bar">
      <button class="save-btn" :disabled="saving" @click="save">
        <span v-if="saving" class="spinner"></span>
        <span v-else class="material-symbols-outlined">save</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--surface);
}
.appbar {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 12px;
  border-bottom: 1px solid var(--outline);
  flex-shrink: 0;
}
.appbar h1 {
  flex: 1;
  font-size: 18px;
  font-weight: 600;
  color: var(--on-surface);
}
.spacer { width: 40px; }
.icon-btn,
.del-btn {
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
.del-btn:hover { background: var(--surface-container); }
.del-btn { color: var(--error); align-self: flex-start; margin-top: 4px; }
.del-placeholder { width: 40px; flex-shrink: 0; }

.scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  max-width: 720px;
  width: 100%;
  margin: 0 auto;
}
.field {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--surface-container);
  border: 1px solid var(--outline);
  border-radius: 12px;
  padding: 0 14px;
  height: 52px;
  transition: border-color 0.2s;
}
.field:focus-within { border-color: var(--primary); border-width: 2px; }
.field.dense { height: 46px; }
.field-icon { font-size: 20px; color: var(--on-surface-variant); }
.field input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on-surface);
  font-size: 15px;
  font-family: inherit;
}
.field input::placeholder { color: var(--on-surface-variant); }

.count-row {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--on-surface-variant);
  margin: 24px 0 12px;
}
.count-row .material-symbols-outlined { font-size: 18px; }

.entry {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 12px;
}
.num {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  margin-top: 9px;
  border-radius: 50%;
  background: var(--primary-container);
  color: var(--on-primary-container);
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 600;
}
.entry-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.add-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  color: var(--primary);
  border: none;
  padding: 8px;
  font-size: 14px;
}
.add-btn .material-symbols-outlined { font-size: 18px; }

.error-box {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--error-container);
  color: var(--on-error-container);
  font-size: 14px;
}
.error-box .material-symbols-outlined { font-size: 20px; }

.bottom-bar {
  flex-shrink: 0;
  padding: 8px 16px 16px;
  border-top: 1px solid var(--outline);
}
.save-btn {
  width: 100%;
  height: 52px;
  border: none;
  border-radius: 16px;
  background: var(--primary);
  color: var(--on-primary);
  display: grid;
  place-items: center;
}
.save-btn:disabled { opacity: 0.6; }
.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--on-primary);
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
