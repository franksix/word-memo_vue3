<script setup lang="ts">
// 根组件：现在只做路由出口，页面交给 router 决定显示哪个。
// 主题在 main.ts 里已初始化（store 创建时会自动读取保存的设置并应用）。
</script>

<template>
  <RouterView />
</template>
