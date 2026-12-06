import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'material-symbols/outlined.css' // 图标字体
import './style.css'
import App from './App.vue'
import router from './router'
import { useThemeStore } from './stores/theme'

const app = createApp(App)
app.use(createPinia())
app.use(router)

// 初始化主题：让 store 生效，把保存的配色/深浅应用到界面上
useThemeStore()

app.mount('#app')
