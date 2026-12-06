<script setup lang="ts">
// 帮助文章页：对照原项目 help/*_page.dart，标题栏 + 可滚动正文。
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getArticle } from '../data/help'

const route = useRoute()
const router = useRouter()

const slug = computed(() => route.params.slug as string)
const article = computed(() => getArticle(slug.value))
</script>

<template>
  <div class="article-page">
    <header class="appbar">
      <button class="icon-btn" title="返回" @click="router.back()">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <h1>{{ article?.title ?? '帮助' }}</h1>
    </header>

    <main class="body">
      <template v-if="article">
        <template v-for="(block, i) in article.blocks" :key="i">
          <p v-if="block.type === 'p'" class="para">{{ block.text }}</p>
          <h2 v-else-if="block.type === 'h'" class="subtitle">{{ block.text }}</h2>
          <ol v-else-if="block.type === 'steps'" class="steps">
            <li v-for="(item, j) in block.items" :key="j">{{ item }}</li>
          </ol>
          <pre v-else-if="block.type === 'code'" class="code">{{ block.text }}</pre>
          <div v-else-if="block.type === 'note'" class="note">{{ block.text }}</div>
        </template>
      </template>
      <p v-else class="para">这篇文章不存在。</p>
    </main>
  </div>
</template>

<style scoped>
.article-page {
  min-height: 100vh;
  background: var(--surface);
}
.appbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 12px;
  background: var(--surface);
  border-bottom: 1px solid var(--outline);
}
.appbar h1 {
  font-size: 17px;
  font-weight: 600;
  color: var(--on-surface);
}
.icon-btn {
  border: none;
  background: transparent;
  color: var(--primary);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
}
.icon-btn:hover { background: var(--surface-container); }

.body {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 24px 40px;
}
.para {
  margin: 0 0 16px;
  font-size: 15px;
  line-height: 1.8;
  color: var(--on-surface);
}
.subtitle {
  margin: 28px 0 12px;
  font-size: 16px;
  font-weight: 600;
  color: var(--primary);
}
.steps {
  margin: 0 0 16px;
  padding-left: 22px;
}
.steps li {
  font-size: 15px;
  line-height: 1.8;
  color: var(--on-surface);
  margin-bottom: 6px;
}
.code {
  margin: 0 0 16px;
  padding: 14px 16px;
  background: var(--surface-container);
  border-radius: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  line-height: 1.6;
  color: var(--on-surface);
  overflow-x: auto;
}
.note {
  margin: 24px 0 8px;
  padding: 14px 16px;
  border-left: 3px solid var(--primary);
  background: var(--secondary-container);
  color: var(--on-secondary-container);
  border-radius: 0 12px 12px 0;
  font-size: 14px;
  line-height: 1.7;
}
</style>
