<script setup lang="ts">
// 本地导入页：调系统文件框选 JSON → 解析 → 确认 → 入库。
// 对照原项目 home_page.dart 的 _onImportTap。
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { insertImportedBook } from '../db'
import { parseLocalFile, type ParseResult } from '../services/importService'
import type { ImportWord } from '../types'

const router = useRouter()
const busy = ref(false)
const pending = ref<ParseResult | null>(null) // 解析成功后等待确认
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2000)
}

// 点"选择文件"：桥接弹系统文件框，读回文件名和内容
async function pickFile() {
  if (busy.value) return
  if (!window.electronAPI?.importFile) {
    showToast('文件通道未就绪，请完全重启软件')
    return
  }
  busy.value = true
  try {
    const file = await window.electronAPI.importFile()
    if (!file) return // 用户取消
    const result = parseLocalFile(file.name, file.content)
    if (result.error) {
      showToast(result.error)
      return
    }
    pending.value = result // 弹确认框
  } catch {
    showToast('读取文件失败')
  } finally {
    busy.value = false
  }
}

// 确认导入
async function confirmImport() {
  const p = pending.value
  if (!p) return
  busy.value = true
  try {
    await insertImportedBook(p.bookName, 'json', p.words as ImportWord[])
    pending.value = null
    showToast(`已导入 ${p.words.length} 个单词`)
    setTimeout(() => router.push('/'), 500)
  } catch {
    showToast('导入失败，请重试')
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="appbar">
      <button class="icon-btn" title="返回" @click="router.push('/')">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <h1>本地导入</h1>
    </header>

    <main class="content">
      <p class="intro">选择一个 JSON 词书文件导入。文件格式：</p>
      <pre class="code">[
  { "word": "apple", "meaning": "苹果" },
  { "word": "banana", "meaning": "香蕉" }
]</pre>

      <button class="primary-btn" :disabled="busy" @click="pickFile">
        <span class="material-symbols-outlined">file_open</span>
        {{ busy ? '处理中…' : '选择 JSON 文件' }}
      </button>
    </main>

    <!-- 导入确认弹窗 -->
    <div v-if="pending" class="overlay" @click.self="pending = null">
      <div class="dialog">
        <div class="dialog-title">{{ pending.bookName }}</div>
        <div class="dialog-body">
          共 {{ pending.words.length }} 条词条<span v-if="pending.skipped > 0">，跳过 {{ pending.skipped }} 条无效数据</span>
        </div>
        <div class="dialog-actions">
          <button class="ghost-btn" @click="pending = null">取消</button>
          <button class="ok-btn" :disabled="busy" @click="confirmImport">确认导入</button>
        </div>
      </div>
    </div>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.page { min-height: 100vh; background: var(--surface); }
.appbar { display: flex; align-items: center; gap: 8px; height: 56px; padding: 0 12px; border-bottom: 1px solid var(--outline); }
.appbar h1 { flex: 1; font-size: 18px; font-weight: 600; color: var(--on-surface); }
.icon-btn { border: none; background: transparent; color: var(--primary); border-radius: 50%; width: 40px; height: 40px; display: grid; place-items: center; }
.content { max-width: 640px; margin: 0 auto; padding: 32px 24px; }
.intro { color: var(--on-surface-variant); font-size: 14px; line-height: 1.6; margin-bottom: 16px; }
.code { background: var(--surface-container); color: var(--on-surface); border-radius: 12px; padding: 16px; font-size: 13px; line-height: 1.5; overflow-x: auto; margin-bottom: 32px; }
.primary-btn { display: inline-flex; align-items: center; gap: 8px; background: var(--primary); color: var(--on-primary); border: none; border-radius: 24px; padding: 12px 24px; font-size: 14px; }
.primary-btn:disabled { opacity: 0.6; }
.overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: grid; place-items: center; z-index: 50; }
.dialog { background: var(--surface); border-radius: 20px; padding: 24px; width: min(340px, 86vw); text-align: center; }
.dialog-title { font-size: 17px; font-weight: 600; color: var(--on-surface); margin-bottom: 12px; word-break: break-all; }
.dialog-body { font-size: 14px; color: var(--on-surface-variant); margin-bottom: 28px; }
.dialog-actions { display: flex; gap: 12px; }
.dialog-actions button { flex: 1; padding: 12px; border: none; border-radius: 14px; font-size: 14px; }
.ghost-btn { background: var(--surface-container); color: var(--on-secondary-container); }
.ok-btn { background: var(--primary); color: var(--on-primary); }
.toast { position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); background: var(--secondary-container); color: var(--on-secondary-container); padding: 10px 20px; border-radius: 20px; font-size: 13px; z-index: 60; max-width: 86vw; }
</style>
