<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
const route = useRoute()
const router = useRouter()
</script>

<template>
  <div class="ph">
    <div class="ph-title">{{ (route.meta.title as string) || '页面' }}</div>
    <p class="ph-desc">这个页面还没做，后续步骤会补上。</p>
    <div class="ph-info">路径：{{ route.path }}</div>
    <button @click="router.back()">← 返回</button>
  </div>
</template>

<style scoped>
.ph {
  max-width: 600px;
  margin: 80px auto;
  text-align: center;
  padding: 0 24px;
}
.ph-title {
  font-size: 22px;
  font-weight: 600;
  color: var(--on-surface);
}
.ph-desc {
  color: var(--on-surface-variant);
  margin: 10px 0 20px;
}
.ph-info {
  font-size: 12px;
  color: var(--on-surface-variant);
  padding: 12px;
  background: var(--surface-container);
  border-radius: 10px;
  margin-bottom: 24px;
}
button {
  background: var(--primary);
  color: var(--on-primary);
  border: none;
  border-radius: 20px;
  padding: 8px 20px;
  font-size: 14px;
}
</style>
