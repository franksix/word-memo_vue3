// 路由表：每个页面对应一个网址路径。原 Flutter 项目用 Navigator.push 跳转，这里改成路由。
import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CreateBookView from '../views/CreateBookView.vue'
import PracticeView from '../views/PracticeView.vue'
import ManageWordsView from '../views/ManageWordsView.vue'
import HelpView from '../views/HelpView.vue'
import ImportView from '../views/ImportView.vue'
import CloudView from '../views/CloudView.vue'
import RecommendedView from '../views/RecommendedView.vue'

const router = createRouter({
  // Electron 加载的是本地文件，用 hash 模式最稳（网址里带 # 那种）
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/create',
      name: 'create',
      component: CreateBookView,
      meta: { title: '创建词书' },
    },
    {
      path: '/manage/:bookId',
      name: 'manage',
      component: ManageWordsView,
      meta: { title: '管理词条' },
    },
    {
      path: '/practice/:bookId',
      name: 'practice',
      component: PracticeView,
      meta: { title: '练习' },
    },
    {
      path: '/import',
      name: 'import',
      component: ImportView,
      meta: { title: '本地导入' },
    },
    {
      path: '/cloud',
      name: 'cloud',
      component: CloudView,
      meta: { title: '云端词书' },
    },
    {
      path: '/recommended',
      name: 'recommended',
      component: RecommendedView,
      meta: { title: '推荐词书' },
    },
    {
      path: '/help',
      name: 'help',
      component: HelpView,
      meta: { title: '帮助中心' },
    },
    {
      path: '/help/:slug',
      name: 'help-article',
      component: () => import('../views/HelpArticleView.vue'),
      meta: { title: '帮助' },
    },
  ],
})

export default router
