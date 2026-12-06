<script setup lang="ts">
// 设置面板：对照原项目 settings_sheet.dart
// 四块：显示模式（深浅）、主题配色、每日提醒、帮助入口。
import { ref, onMounted } from 'vue'
import { useThemeStore, themeStyles } from '../stores/theme'
import type { ThemeStyle, ThemeMode } from '../stores/theme'
import {
  getNotificationEnabled,
  setNotificationEnabled,
  getNotificationHour,
  setNotificationHour,
  getNotificationMinute,
  setNotificationMinute,
} from '../services/settings'

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'help'): void
}>()

const theme = useThemeStore()

// 深浅模式：3 段
const modes: { value: ThemeMode; icon: string; label: string }[] = [
  { value: 'system', icon: 'brightness_auto', label: '跟随系统' },
  { value: 'light', icon: 'light_mode', label: '浅色' },
  { value: 'dark', icon: 'dark_mode', label: '深色' },
]

// 提醒状态：开关 + 时间（用 input type=time，原生时间选择器）
const notifyEnabled = ref(false)
const notifyTime = ref('20:00')
// 开机自启动状态
const autoLaunch = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1800)
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

onMounted(async () => {
  notifyEnabled.value = getNotificationEnabled()
  notifyTime.value = `${pad(getNotificationHour())}:${pad(getNotificationMinute())}`
  // 开机自启动的真实状态问系统要（不是本地存的那份）
  try {
    autoLaunch.value = await window.electronAPI.getAutoLaunch()
  } catch {
    autoLaunch.value = false
  }
})

function pickStyle(value: ThemeStyle) {
  theme.setStyle(value)
}

function pickMode(value: ThemeMode) {
  theme.setMode(value)
}

// 开关提醒：无论桥接是否可用，都先切换开关并记住；排程失败只提示一次，不卡住开关
async function toggleNotify() {
  const next = !notifyEnabled.value
  notifyEnabled.value = next
  setNotificationEnabled(next)
  const [h, m] = notifyTime.value.split(':').map(Number)
  try {
    if (next) await window.electronAPI.scheduleNotification(h, m)
    else await window.electronAPI.cancelNotification()
  } catch {
    showToast('提醒功能暂时不可用')
  }
}

// 改时间：如果提醒开着，同步重新排程
async function changeTime() {
  const [h, m] = notifyTime.value.split(':').map(Number)
  setNotificationHour(h)
  setNotificationMinute(m)
  if (notifyEnabled.value) {
    try {
      await window.electronAPI.scheduleNotification(h, m)
    } catch {
      showToast('提醒功能暂时不可用')
    }
  }
}

// 开机自启动：同样先切状态，再问系统，失败则回滚并提示
async function toggleAutoLaunch() {
  const next = !autoLaunch.value
  try {
    const ok = await window.electronAPI.setAutoLaunch(next)
    autoLaunch.value = ok
    if (!ok) showToast('设置开机启动失败')
  } catch {
    showToast('设置开机启动失败')
  }
}

function goHelp() {
  emit('close')
  emit('help')
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="sheet">
      <div class="handle"></div>

      <!-- 显示模式 -->
      <section>
        <h3><span class="material-symbols-outlined">brightness_6</span>显示模式</h3>
        <div class="segmented">
          <button
            v-for="m in modes"
            :key="m.value"
            :class="{ active: theme.mode === m.value }"
            @click="pickMode(m.value)"
          >
            <span class="material-symbols-outlined">{{ m.icon }}</span>
            <span>{{ m.label }}</span>
          </button>
        </div>
      </section>

      <div class="divider"></div>

      <!-- 主题配色 -->
      <section>
        <h3><span class="material-symbols-outlined">palette</span>主题配色</h3>
        <div class="dots">
          <button
            v-for="s in themeStyles"
            :key="s.value"
            class="dot-wrap"
            :title="s.desc"
            @click="pickStyle(s.value)"
          >
            <span
              class="dot"
              :style="{ background: s.color }"
              :class="{ selected: theme.style === s.value }"
            >
              <span v-if="theme.style === s.value" class="material-symbols-outlined">check</span>
            </span>
            <span class="dot-label">{{ s.label }}</span>
          </button>
        </div>
      </section>

      <div class="divider"></div>

      <!-- 每日提醒 -->
      <section>
        <div class="row">
          <h3><span class="material-symbols-outlined">notifications_active</span>每日提醒</h3>
          <div class="row-right">
            <input
              v-if="notifyEnabled"
              type="time"
              v-model="notifyTime"
              class="time-input"
              @change="changeTime"
            />
            <button
              class="switch"
              :class="{ on: notifyEnabled }"
              role="switch"
              :aria-checked="notifyEnabled"
              @click="toggleNotify"
            ><span class="knob"></span></button>
          </div>
        </div>
        <p class="hint">软件保持打开时，到点会弹一条温柔提醒</p>
      </section>

      <div class="divider"></div>

      <!-- 开机自启动 -->
      <section>
        <div class="row">
          <h3><span class="material-symbols-outlined">power_settings_new</span>开机自启动</h3>
          <button
            class="switch"
            :class="{ on: autoLaunch }"
            role="switch"
            :aria-checked="autoLaunch"
            @click="toggleAutoLaunch"
          ><span class="knob"></span></button>
        </div>
        <p class="hint">开机后自动运行记单词，配合提醒一起用</p>
      </section>

      <div class="divider"></div>

      <!-- 帮助入口 -->
      <button class="help-row" @click="goHelp">
        <span class="material-symbols-outlined">help_outline</span>
        <span>帮助</span>
        <span class="material-symbols-outlined chevron">chevron_right</span>
      </button>

      <div v-if="toast" class="toast">{{ toast }}</div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: flex-end;
  z-index: 80;
}
/* 和模式选择面板同一套规范：最大 640px 居中、四角圆角、底部留 16px */
.sheet {
  position: relative;
  width: 100%;
  max-width: 640px;
  margin: 0 auto 16px;
  background: var(--surface);
  border-radius: 24px;
  padding: 8px 24px 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  animation: slide-up 0.25s ease-out;
}
@keyframes slide-up {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}
.handle {
  width: 36px;
  height: 4px;
  border-radius: 2px;
  background: var(--outline);
  margin: 4px auto 16px;
}
section { padding: 4px 0; }
h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: 600;
  color: var(--on-surface);
}
h3 .material-symbols-outlined {
  font-size: 20px;
  color: var(--primary);
}
.divider {
  height: 1px;
  background: var(--outline);
  margin: 18px 0;
  opacity: 0.5;
}

/* 分段按钮 */
.segmented {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--surface-container);
  border-radius: 14px;
}
.segmented button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 4px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--on-surface-variant);
  font-size: 13px;
  transition: background 0.15s, color 0.15s;
}
.segmented button.active {
  background: var(--surface);
  color: var(--primary);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}
.segmented .material-symbols-outlined { font-size: 18px; }

/* 配色圆点 */
.dots {
  display: flex;
  justify-content: space-around;
}
.dot-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  border: none;
  background: transparent;
  padding: 4px;
}
.dot {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 3px solid transparent;
  color: #fff;
  transition: transform 0.15s, box-shadow 0.15s;
}
.dot.selected {
  border-color: var(--on-surface);
  box-shadow: 0 0 0 4px var(--surface-container);
}
.dot .material-symbols-outlined { font-size: 22px; }
.dot-label {
  font-size: 12px;
  color: var(--on-surface-variant);
}

/* 每日提醒 */
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.row h3 { margin-bottom: 0; }
.row-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.time-input {
  background: var(--surface-container);
  color: var(--primary);
  border: 1px solid var(--outline);
  border-radius: 8px;
  padding: 6px 8px;
  font-size: 14px;
  color-scheme: light;
}
.hint {
  margin: 10px 0 0 28px;
  font-size: 12px;
  color: var(--on-surface-variant);
}
.switch {
  width: 48px;
  height: 28px;
  border-radius: 14px;
  border: none;
  background: var(--outline);
  padding: 3px;
  transition: background 0.2s;
}
.switch.on { background: var(--primary); }
.knob {
  display: block;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s;
}
.switch.on .knob { transform: translateX(20px); }

/* 帮助行 */
.help-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 8px 0;
  border: none;
  background: transparent;
  color: var(--on-surface);
  font-size: 15px;
  text-align: left;
}
.help-row .material-symbols-outlined { color: var(--primary); }
.help-row .chevron {
  margin-left: auto;
  color: var(--on-surface-variant);
}

.toast {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--secondary-container);
  color: var(--on-secondary-container);
  padding: 8px 16px;
  border-radius: 18px;
  font-size: 12px;
  white-space: nowrap;
}
</style>
