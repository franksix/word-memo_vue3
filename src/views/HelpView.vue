<script setup lang="ts">
// 帮助中心目录页：对照原项目 help_page.dart 的田字格布局。
// 上排 创建 | 云端，中间 理念 独占一行，下排 本地 | 练习。
// 原页面无标题栏、整页延伸到屏幕边缘；桌面软件没有系统返回键，左上角补一个返回按钮。
import { useRouter } from 'vue-router'

const router = useRouter()

const cells = [
  { label: '创建', slug: 'create' },
  { label: '云端', slug: 'cloud' },
  { label: '理念', slug: 'concept', wide: true },
  { label: '本地', slug: 'local' },
  { label: '练习', slug: 'practice' },
]

function open(slug: string) {
  router.push({ name: 'help-article', params: { slug } })
}
</script>

<template>
  <div class="help-home">
    <!-- 返回入口（桌面软件没有系统返回键） -->
    <button class="back-btn" title="返回" @click="router.back()">
      <span class="material-symbols-outlined">arrow_back</span>
    </button>

    <!-- 上半段：创建 | 云端 -->
    <div class="row grow">
      <button class="cell" @click="open('create')">创建</button>
      <span class="vline"></span>
      <button class="cell" @click="open('cloud')">云端</button>
    </div>

    <div class="hline"></div>

    <!-- 理念：独占一行 -->
    <div class="row single">
      <button class="cell" @click="open('concept')">理念</button>
    </div>

    <div class="hline"></div>

    <!-- 下半段：本地 | 练习 -->
    <div class="row grow">
      <button class="cell" @click="open('local')">本地</button>
      <span class="vline"></span>
      <button class="cell" @click="open('practice')">练习</button>
    </div>
  </div>
</template>

<style scoped>
.help-home {
  position: relative;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  overflow: hidden;
}
.back-btn {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 2;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--primary);
  cursor: pointer;
}
.back-btn:hover { background: var(--surface-container); }

.row {
  display: flex;
  align-items: stretch;
  justify-content: center;
}
.row.grow { flex: 1; min-height: 0; }
.row.single { height: 120px; flex: none; }

.cell {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--on-surface);
  font-size: 20px;
  font-weight: 500;
  letter-spacing: 2px;
  cursor: pointer;
  transition: background 0.15s;
}
.cell:hover { background: var(--surface-container); }
.cell:active { background: var(--surface-container-high, var(--surface-container)); }

/* 横线：左右留 12，两端渐隐 */
.hline {
  height: 1px;
  flex: none;
  margin: 0 12px;
  background: linear-gradient(
    to right,
    transparent 0%,
    var(--outline) 12%,
    var(--outline) 88%,
    transparent 100%
  );
  opacity: 0.6;
}
/* 竖线：上下两端渐隐 */
.vline {
  width: 1px;
  flex: none;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    var(--outline) 8%,
    var(--outline) 92%,
    transparent 100%
  );
  opacity: 0.6;
}
</style>
