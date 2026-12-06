// 主题管理：记住当前选的配色和深浅模式，负责切换和保存。
// "风格"4 种：monet（莫奈）/ paper（纸张）/ glacier（冰川）/ peach（蜜桃）
// "模式"3 种：system（跟随系统）/ light（浅色）/ dark（深色）
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import {
  getThemeMode,
  setThemeMode,
  getThemeStyle,
  setThemeStyle,
} from '../services/settings'

export type ThemeStyle = 'monet' | 'paper' | 'glacier' | 'peach'
export type ThemeMode = 'system' | 'light' | 'dark'

export const themeStyles: { value: ThemeStyle; label: string; desc: string; color: string }[] = [
  { value: 'monet', label: '莫奈', desc: '低饱和灰绿，安静温柔', color: '#4a7a73' },
  { value: 'paper', label: '纸张', desc: '复古米棕，像旧书页', color: '#8b6d50' },
  { value: 'glacier', label: '冰川', desc: '冷静蓝灰，清爽克制', color: '#45526b' },
  { value: 'peach', label: '蜜桃', desc: '暖调豆沙，柔和亲切', color: '#8c6a6a' },
]

export const useThemeStore = defineStore('theme', () => {
  const style = ref<ThemeStyle>(getThemeStyle() as ThemeStyle)
  const mode = ref<ThemeMode>(getThemeMode() as ThemeMode)

  // 系统当前是不是深色，用来支持"跟随系统"这个选项
  const systemDark = ref(
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches,
  )

  // 最终生效的深浅：system 就看系统，否则用用户选的
  const isDark = computed(() =>
    mode.value === 'system' ? systemDark.value : mode.value === 'dark',
  )

  // 把当前选择应用到网页上（改 html 的两个属性），并保存
  function apply() {
    const root = document.documentElement
    root.setAttribute('data-style', style.value)
    root.setAttribute('data-mode', isDark.value ? 'dark' : 'light')
    setThemeStyle(style.value)
    setThemeMode(mode.value)
  }

  function setStyle(value: ThemeStyle) {
    style.value = value
  }
  function setMode(value: ThemeMode) {
    mode.value = value
  }

  // 监听系统深浅变化：仅在"跟随系统"模式下需要更新
  if (typeof matchMedia !== 'undefined') {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      systemDark.value = e.matches
    })
  }

  // 只要风格或模式变了，就自动应用 + 保存
  watch([style, mode, isDark], apply, { immediate: true })

  return { style, mode, isDark, setStyle, setMode, apply }
})
