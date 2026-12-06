import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

const root = process.cwd()

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      lib: { entry: resolve(root, 'electron/main.ts') }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      lib: { entry: resolve(root, 'electron/preload.ts') }
    }
  },
  renderer: {
    root,
    plugins: [vue()],
    build: {
      rolldownOptions: { input: resolve(root, 'index.html') }
    }
  }
})
