<script setup lang="ts">
// 模式选择面板：对照原项目 mode_select_sheet.dart
// 从底部弹出的两张卡片，用当前词书第一个词做示例，点哪张就进哪种练习模式。
import type { Word } from '../types'

defineProps<{ sample: Word }>()
const emit = defineEmits<{
  (e: 'select', mode: 'wordToMeaning' | 'meaningToWord'): void
  (e: 'close'): void
}>()
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="sheet">
      <div class="handle"></div>
      <div class="cards">
        <!-- 看单词写意译 -->
        <button class="card" @click="emit('select', 'wordToMeaning')">
          <div class="sample">{{ sample.word }}</div>
          <div class="input-preview">
            <span class="material-symbols-outlined">translate</span>
            <span>输入释义</span>
          </div>
        </button>
        <!-- 看意译写单词 -->
        <button class="card" @click="emit('select', 'meaningToWord')">
          <div class="sample">{{ sample.meaning }}</div>
          <div class="input-preview">
            <span class="material-symbols-outlined">abc</span>
            <span>输入单词</span>
          </div>
        </button>
      </div>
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
.sheet {
  width: 100%;
  max-width: 640px; /* Material Design 3：大屏上底部弹层最大 640dp，与原 Flutter 版一致 */
  margin: 0 auto 16px; /* 水平居中，底部留 16px 让圆角露出来 */
  background: var(--surface);
  border-radius: 24px; /* 四角圆角，做成悬浮卡片而非贴底 */
  padding: 8px 16px 24px;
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
.cards {
  display: flex;
  gap: 12px;
}
.card {
  flex: 1;
  min-width: 0;
  text-align: left;
  background: var(--surface-container);
  border: 1px solid var(--outline);
  border-radius: 16px;
  padding: 18px 16px;
  color: var(--on-surface);
  transition: border-color 0.2s, transform 0.15s;
}
.card:hover { border-color: var(--primary); }
.card:active { transform: scale(0.97); }
.sample {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.4;
  margin-bottom: 24px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.input-preview {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: var(--surface);
  border: 1px solid var(--outline);
  border-radius: 10px;
  color: var(--on-surface-variant);
  font-size: 12px;
}
.input-preview .material-symbols-outlined { font-size: 16px; }
</style>
