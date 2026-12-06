<script setup lang="ts">
// 波浪进度条：对照原项目 squiggly_progress_bar.dart
// 已走过的部分是流动的正弦波，未走过的是直线，播放头前波形平滑衰减。
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'

const props = withDefaults(
  defineProps<{
    progress: number // 0.0 ~ 1.0
    height?: number
    activeColor?: string
    inactiveColor?: string
  }>(),
  { height: 6, activeColor: '#4a7a73', inactiveColor: '#cfd2c8' },
)

const canvas = ref<HTMLCanvasElement | null>(null)
const phase = ref(0) // 波浪滚动的相位
let raf = 0
let last = 0

const WAVELENGTH = 22
const FADE_LENGTH = 18
const PERIOD = 700 // 一个波长滚完的毫秒数

function draw() {
  const el = canvas.value
  if (!el) return
  const dpr = window.devicePixelRatio || 1
  const cssW = el.clientWidth
  const cssH = props.height
  // 按屏幕像素比放大画布，保证清晰
  if (el.width !== Math.round(cssW * dpr) || el.height !== Math.round(cssH * dpr)) {
    el.width = Math.round(cssW * dpr)
    el.height = Math.round(cssH * dpr)
  }
  const ctx = el.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cssW, cssH)

  const cy = cssH / 2
  const strokeWidth = cssH * 0.6
  const radius = strokeWidth / 2

  // 1. 未播放段：整条直线打底
  ctx.strokeStyle = props.inactiveColor
  ctx.lineWidth = strokeWidth
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(radius, cy)
  ctx.lineTo(cssW - radius, cy)
  ctx.stroke()

  const progress = Math.max(0, Math.min(1, props.progress))
  if (progress <= 0) return

  // 2. 已播放段：正弦波
  const activeWidth = cssW * progress
  const amplitude = (cssH - strokeWidth) / 2
  const phaseOffset = phase.value * WAVELENGTH

  ctx.strokeStyle = props.activeColor
  ctx.lineWidth = strokeWidth
  ctx.lineJoin = 'round'
  ctx.beginPath()
  let first = true
  for (let x = radius; x <= activeWidth; x += 2) {
    const distToEdge = activeWidth - x
    const fade = distToEdge < FADE_LENGTH ? Math.max(0, Math.min(1, distToEdge / FADE_LENGTH)) : 1
    const y = cy + amplitude * fade * Math.sin(((x + phaseOffset) / WAVELENGTH) * 2 * Math.PI)
    if (first) {
      ctx.moveTo(x, y)
      first = false
    } else {
      ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
}

function loop(t: number) {
  if (!last) last = t
  const dt = t - last
  last = t
  phase.value = (phase.value + dt / PERIOD) % 1
  draw()
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  raf = requestAnimationFrame(loop)
})
onUnmounted(() => cancelAnimationFrame(raf))
watch(() => [props.progress, props.activeColor, props.inactiveColor], draw)

const canvasStyle = computed(() => ({ width: '100%', height: `${props.height}px`, display: 'block' }))
</script>

<template>
  <canvas ref="canvas" :style="canvasStyle"></canvas>
</template>
