<script setup lang="ts">
// 练习页：对照原项目 practice_page.dart，是整个 App 的核心。
// 从路由拿词书 ID 和练习模式，读出单词后开始一题一题练。
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getWordsByBook } from '../db'
import { useThemeStore } from '../stores/theme'
import {
  checkMeaning,
  checkWord,
  canSubmitMeaning,
  canSubmitWord,
} from '../services/answerChecker'
import SquigglyProgressBar from '../components/SquigglyProgressBar.vue'
import { renderShareCard, shareFileName } from '../services/shareImage'
import type { Word } from '../types'

const route = useRoute()
const router = useRouter()
const theme = useThemeStore()

const bookId = route.params.bookId as string
const mode = (route.query.mode as string) === 'meaningToWord' ? 'meaningToWord' : 'wordToMeaning'
const isWordToMeaning = mode === 'wordToMeaning'

const words = ref<Word[]>([])
const loading = ref(true)
const index = ref(0)
const input = ref('')
const inputEl = ref<HTMLInputElement | null>(null)

// 提示机制（阈值和原项目一致）
const PROMPT_THRESHOLD = 3
const REVEAL_THRESHOLD = 2
const wrongCount = ref(0)
const helpEnabled = ref(false)
const helpDeclined = ref(false)
const answerShownAtCount = ref(0)
const answerVisible = ref(false)
const askHelpDialog = ref(false)

// 提交/完成状态
const submitted = ref(false)
const finishing = ref(false)
const finished = ref(false)
const finishMessage = ref('')
const shaking = ref(false)
const sharing = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1800)
}

// 生成分享图并调系统保存窗口（对照原项目 _shareResult）
async function shareResult() {
  if (sharing.value) return
  sharing.value = true
  try {
    const dataUrl = renderShareCard({
      count: words.value.length,
      message: finishMessage.value,
      style: theme.style,
      isDark: theme.isDark,
    })
    const name = shareFileName(words.value.length)
    // 优先走系统保存窗口；桥接不可用时降级为浏览器下载，保证一定能存下来
    if (window.electronAPI?.saveImage) {
      const saved = await window.electronAPI.saveImage(name, dataUrl)
      if (saved) showToast('图片已保存')
    } else {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = name
      a.click()
      showToast('图片已保存到下载目录（若想用系统保存窗口，请完全退出软件后重新打开）')
    }
  } catch (err) {
    console.error('分享图片失败:', err)
    // 即使系统保存窗口出错，也用浏览器下载兜底
    try {
      const dataUrl = renderShareCard({
        count: words.value.length,
        message: finishMessage.value,
        style: theme.style,
        isDark: theme.isDark,
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = shareFileName(words.value.length)
      a.click()
      showToast('图片已保存到下载目录（若想用系统保存窗口，请完全退出软件后重新打开）')
    } catch {
      showToast(`生成图片失败：${err instanceof Error ? err.message : String(err)}`)
    }
  } finally {
    sharing.value = false
  }
}

const finishMessages = [
  '今天的心流时刻。',
  '知识又悄悄增加了一点。',
  '很棒，今天的光线刚刚好。',
  '慢慢来，比较快。',
  '让这些词在脑袋里安静地睡一觉吧。',
  '今天的专注，值得给自己泡杯茶。',
  '不慌不忙，你又变强了一点点。',
]

const currentWord = computed(() =>
  index.value >= 0 && index.value < words.value.length ? words.value[index.value] : null,
)
const promptText = computed(() =>
  currentWord.value ? (isWordToMeaning ? currentWord.value.word : currentWord.value.meaning) : '',
)
const answerText = computed(() =>
  currentWord.value ? (isWordToMeaning ? currentWord.value.meaning : currentWord.value.word) : '',
)
const prevText = computed(() => {
  if (index.value <= 0) return ''
  const prev = words.value[index.value - 1]
  return isWordToMeaning ? prev.word : prev.meaning
})
const progress = computed(() =>
  finishing.value ? 1 : words.value.length ? index.value / words.value.length : 0,
)
const canSubmit = computed(() =>
  finishing.value
    ? false
    : isWordToMeaning
      ? canSubmitMeaning(input.value)
      : canSubmitWord(input.value),
)
const showPromptButton = computed(
  () => !helpEnabled.value && !helpDeclined.value && wrongCount.value >= PROMPT_THRESHOLD,
)
const showRevealButton = computed(
  () => helpEnabled.value && wrongCount.value - answerShownAtCount.value >= REVEAL_THRESHOLD,
)

// 进度条颜色：深色模式下用白色系（和原项目一致）
const barActive = computed(() => (theme.isDark ? 'rgba(255,255,255,0.9)' : 'var(--primary)'))
const barInactive = computed(() =>
  theme.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(79,86,80,0.2)',
)

function focusInput() {
  nextTick(() => inputEl.value?.focus())
}

function submit() {
  if (!canSubmit.value || !currentWord.value) return
  const correct = isWordToMeaning
    ? checkMeaning(input.value, currentWord.value.meaning)
    : checkWord(input.value, currentWord.value.word)

  if (correct) {
    next()
  } else {
    submitted.value = true
    wrongCount.value++
    // 触发抖动动画
    shaking.value = false
    nextTick(() => {
      shaking.value = true
      setTimeout(() => (shaking.value = false), 420)
    })
  }
}

function onInput() {
  submitted.value = false
}

function onPromptAnswer(agree: boolean) {
  askHelpDialog.value = false
  if (agree) {
    helpEnabled.value = true
    answerShownAtCount.value = wrongCount.value
  } else {
    helpDeclined.value = true
  }
}

function revealAnswer() {
  answerVisible.value = true
  answerShownAtCount.value = wrongCount.value
}

function next() {
  const nextIndex = index.value + 1
  if (nextIndex >= words.value.length) {
    finishing.value = true
    setTimeout(() => {
      finishing.value = false
      finished.value = true
      finishMessage.value = finishMessages[Math.floor(Math.random() * finishMessages.length)]
    }, 600)
    return
  }
  index.value = nextIndex
  submitted.value = false
  input.value = ''
  wrongCount.value = 0
  answerShownAtCount.value = 0
  answerVisible.value = false
  focusInput()
}

function restart() {
  index.value = 0
  submitted.value = false
  finished.value = false
  finishing.value = false
  finishMessage.value = ''
  input.value = ''
  wrongCount.value = 0
  helpEnabled.value = false
  helpDeclined.value = false
  answerShownAtCount.value = 0
  answerVisible.value = false
  focusInput()
}

onMounted(async () => {
  words.value = await getWordsByBook(bookId)
  loading.value = false
  focusInput()
})
</script>

<template>
  <div class="practice" :class="{ dark: theme.isDark }">
    <!-- 加载中 -->
    <div v-if="loading" class="center-msg">加载中…</div>

    <!-- 空词书 -->
    <div v-else-if="words.length === 0" class="center-msg">
      <span class="material-symbols-outlined big-icon">inbox</span>
      <p>词书为空</p>
      <button class="text-btn" @click="router.back()">返回</button>
    </div>

    <!-- 练习中 -->
    <div v-else-if="!finished" class="practice-body">
      <!-- 波浪进度条 -->
      <div class="progress-wrap">
        <SquigglyProgressBar
          :progress="progress"
          :height="6"
          :active-color="barActive"
          :inactive-color="barInactive"
        />
      </div>

      <!-- 题目区：用 key 触发整块切换动画 -->
      <div class="lyrics-area">
        <Transition name="slide" mode="out-in">
          <div :key="index" class="lyrics-inner">
            <div v-if="prevText" class="prev-text">{{ prevText }}</div>
            <div v-else class="prev-placeholder"></div>

            <div class="prompt-wrap" :class="{ shake: shaking }">
              <div class="prompt">{{ promptText }}</div>
            </div>

            <Transition name="fade">
              <div v-if="answerVisible" class="answer">答案：{{ answerText }}</div>
            </Transition>
          </div>
        </Transition>
      </div>

      <!-- 帮助按钮区 -->
      <div class="help-area">
        <Transition name="fade">
          <button v-if="showPromptButton" class="help-btn" @click="askHelpDialog = true">需要帮助？</button>
          <button v-else-if="showRevealButton" class="help-btn" @click="revealAnswer">查看答案</button>
        </Transition>
      </div>

      <!-- 底部输入 -->
      <div class="input-bar">
        <div class="input-box">
          <input
            ref="inputEl"
            v-model="input"
            type="text"
            :placeholder="isWordToMeaning ? '输入中文释义…' : '输入英文单词…'"
            :readonly="finishing"
            @input="onInput"
            @keyup.enter="submit"
          />
          <button
            class="submit-btn"
            :class="{ active: canSubmit }"
            :disabled="!canSubmit"
            @click="submit"
          >
            <span class="material-symbols-outlined">{{ submitted ? 'refresh' : 'arrow_upward' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 完成页 -->
    <div v-else class="finish">
      <div class="finish-icon-wrap">
        <span class="material-symbols-outlined finish-icon">check_circle</span>
      </div>
      <div class="finish-count">
        <span class="finish-num">{{ words.length }}</span>
        <span class="finish-unit">个单词</span>
      </div>
      <p class="finish-msg">{{ finishMessage }}</p>
      <!-- 分享：保存图片 / 系统分享 -->
      <button class="share-btn" :disabled="sharing" title="保存图片或分享" @click="shareResult">
        <span v-if="sharing" class="loading-spinner"></span>
        <span v-else class="material-symbols-outlined">ios_share</span>
      </button>
      <div class="finish-actions">
        <button class="restart-btn" @click="restart">
          <span class="material-symbols-outlined">replay</span>
        </button>
        <button class="home-btn" @click="router.back()">
          <span class="material-symbols-outlined">home</span>
        </button>
      </div>
    </div>

    <!-- 轻提示 -->
    <div v-if="toast" class="toast">{{ toast }}</div>

    <!-- 求助确认弹窗 -->
    <div v-if="askHelpDialog" class="overlay" @click.self="askHelpDialog = false">
      <div class="dialog">
        <p>是否允许再答错后显示答案？</p>
        <div class="dialog-actions">
          <button class="ghost-btn" @click="onPromptAnswer(false)">不用</button>
          <button class="primary-btn" @click="onPromptAnswer(true)">好的</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.practice {
  min-height: 100vh;
  background: var(--surface);
  display: flex;
  flex-direction: column;
  color: var(--on-surface);
}
.center-msg {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--on-surface-variant);
}
.big-icon { font-size: 56px; }
.text-btn { background: none; border: none; color: var(--primary); font-size: 15px; }

.practice-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.progress-wrap { padding: 16px 24px 0; flex-shrink: 0; }

.lyrics-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 32px;
  overflow: hidden;
}
.lyrics-inner {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.prev-text {
  font-size: 20px;
  font-weight: 500;
  color: var(--on-surface-variant);
  opacity: 0.45;
  margin-bottom: 60px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.prev-placeholder { height: 28px; margin-bottom: 60px; }
.prompt-wrap { max-width: 100%; }
.prompt {
  font-size: 42px;
  font-weight: 700;
  letter-spacing: 2px;
  line-height: 1.3;
  word-break: break-word;
  color: var(--on-surface);
}
.dark .prompt { text-shadow: 0 4px 10px rgba(0, 0, 0, 0.5); }
.answer {
  margin-top: 20px;
  font-size: 16px;
  font-style: italic;
  color: var(--on-surface-variant);
  line-height: 1.4;
}
.shake { animation: shake 0.4s ease-in-out; }
@keyframes shake {
  0% { transform: translateX(0); }
  15% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  65% { transform: translateX(-8px); }
  85% { transform: translateX(8px); }
  100% { transform: translateX(0); }
}
.slide-enter-active, .slide-leave-active { transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1); }
.slide-enter-from { opacity: 0; transform: translateY(30px) scale(0.95); }
.slide-leave-to { opacity: 0; transform: translateY(-30px) scale(0.95); }
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.help-area { height: 44px; flex-shrink: 0; display: grid; place-items: center; }
.help-btn { background: none; border: none; color: var(--primary); font-size: 14px; padding: 8px 16px; }

.input-bar { padding: 0 24px 32px; flex-shrink: 0; }
.input-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 6px 6px 20px;
  background: var(--surface-container);
  border: 1px solid var(--outline);
  border-radius: 24px;
}
.input-box input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on-surface);
  font-size: 18px;
  font-weight: 500;
  font-family: inherit;
  min-width: 0;
}
.input-box input::placeholder { color: var(--on-surface-variant); opacity: 0.6; }
.submit-btn {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border: none;
  border-radius: 50%;
  background: var(--surface-container);
  color: var(--on-surface-variant);
  opacity: 0.5;
  display: grid;
  place-items: center;
  transition: all 0.2s;
}
.submit-btn.active { background: var(--primary); color: var(--on-primary); opacity: 1; }

.finish {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px;
}
.finish-icon-wrap {
  padding: 28px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--primary) 15%, transparent);
}
.finish-icon { font-size: 64px; color: var(--primary); }
.finish-count { display: flex; align-items: baseline; gap: 8px; margin-top: 32px; }
.finish-num { font-size: 64px; font-weight: 700; color: var(--primary); }
.finish-unit { font-size: 20px; color: var(--on-surface-variant); }
.finish-msg { font-size: 18px; font-style: italic; color: var(--on-surface); opacity: 0.85; margin-top: 16px; text-align: center; }
.share-btn {
  margin-top: 24px;
  width: 48px;
  height: 48px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--on-surface);
  opacity: 0.5;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.share-btn:hover:not(:disabled) { background: var(--surface-container); opacity: 0.8; }
.share-btn:disabled { cursor: default; }
.share-btn .material-symbols-outlined { font-size: 28px; }
.loading-spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--outline);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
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
.finish-actions { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 400px; margin-top: 32px; }
.restart-btn, .home-btn {
  height: 56px;
  border-radius: 16px;
  display: grid;
  place-items: center;
}
.restart-btn { background: var(--primary); color: var(--on-primary); border: none; }
.home-btn { background: transparent; color: var(--on-surface); border: 1px solid var(--outline); }
.restart-btn .material-symbols-outlined, .home-btn .material-symbols-outlined { font-size: 28px; }

.overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: grid; place-items: center; z-index: 50; }
.dialog { background: var(--surface); border-radius: 20px; padding: 24px; width: min(320px, 86vw); text-align: center; }
.dialog p { color: var(--on-surface); margin-bottom: 28px; }
.dialog-actions { display: flex; gap: 12px; }
.dialog-actions button { flex: 1; padding: 12px; border: none; border-radius: 14px; font-size: 14px; }
.ghost-btn { background: var(--surface-container); color: var(--on-surface); }
.primary-btn { background: var(--primary); color: var(--on-primary); }
</style>
