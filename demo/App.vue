<script setup lang="ts">
import { computed, ref } from 'vue'
import DefaultPage from './pages/Default.vue'
import TreePage from './pages/Tree.vue'

// demo 页面路由表：hash 路径 -> 页面组件 + 导航文案
const routes = [
  { path: '/default', label: '基础表格', component: DefaultPage },
  { path: '/tree', label: '树形表格', component: TreePage }
] as const

type RoutePath = typeof routes[number]['path']

// 默认落到第一个页面
const DEFAULT_PATH: RoutePath = routes[0].path

// 从 hash 解析出合法路径；非法或空则回退到默认页
function resolvePath(hash: string): RoutePath {
  const path = hash.replace(/^#/, '') as RoutePath
  return routes.some(route => route.path === path) ? path : DEFAULT_PATH
}

const currentPath = ref<RoutePath>(resolvePath(window.location.hash))

const currentRoute = computed(
  () => routes.find(route => route.path === currentPath.value) ?? routes[0]
)

function navigate(path: RoutePath) {
  window.location.hash = path
}

// 监听 hash 变化（点击导航 / 前进 / 后退 / 手动改 hash）
window.addEventListener('hashchange', () => {
  currentPath.value = resolvePath(window.location.hash)
})
</script>

<template>
  <div class="demo">
    <nav class="demo__nav">
      <a
        v-for="route in routes"
        :key="route.path"
        class="btn"
        :class="{ 'btn--active': currentPath === route.path }"
        :href="`#${route.path}`"
        @click="navigate(route.path)"
      >
        {{ route.label }}
      </a>
    </nav>
    <main class="demo__content">
      <component :is="currentRoute.component" />
    </main>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.demo__nav {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.demo__content {
  flex: 1;
  padding: 10px;
  min-height: 0;
}
</style>
