<script setup lang="ts">
// 云端绑定页：填 Raw 链接 → 下载解析 → 新建词书并记住链接（可后续同步）。
// 对照原项目 cloud_guide_page.dart。
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { insertImportedBook } from '../db'
import { fetchFromUrl, bookNameFromUrl } from '../services/importService'
import { setCloudUrlByBookId } from '../services/settings'

const router = useRouter()
const url = ref('')
const name = ref('')
const busy = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2200)
}

async function bind() {
  if (busy.value) return
  const link = url.value.trim()
  if (!link) return showToast('请先填入链接')
  if (!link.startsWith('http')) return showToast('链接必须以 http 或 https 开头')

  let bookName = name.value.trim()
  if (!bookName) {
    bookName = bookNameFromUrl(link) || '云端词书'
  }

  busy.value = true
  try {
    const result = await fetchFromUrl(link)
    if (result.error || !result.words) {
      showToast('添加失败：' + (result.error ?? '未知错误'))
      return
    }
    const newId = await insertImportedBook(bookName, 'cloud', result.words)
    await setCloudUrlByBookId(newId, link)
    showToast(`已添加 ${result.words.length} 个单词`)
    setTimeout(() => router.push('/'), 600)
  } catch {
    showToast('添加失败，请重试')
  } finally {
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
      <h1>云端词书</h1>
    </header>

    <main class="content">
      <p class="intro">填入 JSON 文件的 Raw 链接，添加后可随时在首页同步最新内容。</p>
      <button class="help-link" @click="router.push('/help')">
        <span class="material-symbols-outlined">help_outline</span> 不会获取链接？查看教程
      </button>

      <label class="field">
        <span>词书名</span>
        <input v-model="name" type="text" placeholder="不填则用文件名" />
      </label>
      <label class="field">
        <span>Raw 链接</span>
        <input v-model="url" type="text" placeholder="https://.../raw/main/words.json" />
      </label>

      <button class="primary-btn" :disabled="busy" @click="bind">
        <span v-if="busy" class="material-symbols-outlined spinning">progress_activity</span>
        <span v-else class="material-symbols-outlined">cloud_download</span>
        {{ busy ? '正在下载…' : '添加' }}
      </button>
    </main>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.page { min-height: 100vh; background: var(--surface); }
.appbar { display: flex; align-items: center; gap: 8px; height: 56px; padding: 0 12px; border-bottom: 1px solid var(--outline); }
.appbar h1 { flex: 1; font-size: 18px; font-weight: 600; color: var(--on-surface); }
.icon-btn { border: none; background: transparent; color: var(--primary); border-radius: 50%; width: 40px; height: 40px; display: grid; place-items: center; }
.content { max-width: 560px; margin: 0 auto; padding: 32px 24px; }
.intro { color: var(--on-surface-variant); font-size: 14px; line-height: 1.6; }
.help-link { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; color: var(--primary); font-size: 13px; padding: 8px 0 24px; cursor: pointer; }
.help-link .material-symbols-outlined { font-size: 18px; }
.field { display: block; margin-bottom: 20px; }
.field span { display: block; font-size: 13px; color: var(--on-surface-variant); margin-bottom: 8px; }
.field input { width: 100%; box-sizing: border-box; padding: 14px 16px; border: 1px solid var(--outline); border-radius: 12px; background: var(--surface); color: var(--on-surface); font-size: 15px; }
.field input:focus { outline: 2px solid var(--primary); border-color: transparent; }
.primary-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; background: var(--primary); color: var(--on-primary); border: none; border-radius: 28px; padding: 14px; font-size: 15px; margin-top: 8px; }
.primary-btn:disabled { opacity: 0.6; }
.spinning { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.toast { position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); background: var(--secondary-container); color: var(--on-secondary-container); padding: 10px 20px; border-radius: 20px; font-size: 13px; z-index: 60; max-width: 86vw; }
</style>
