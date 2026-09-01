<script setup lang="ts">
import { computed, ref } from 'vue'
import AutoScrollPage from './pages/AutoScroll.vue'
import BigDataPage from './pages/BigData.vue'
import ColumnFixedPage from './pages/ColumnFixed.vue'
import ColumnResizePage from './pages/ColumnResize.vue'
import CrossHoverPage from './pages/CrossHover.vue'
import DefaultPage from './pages/Default.vue'
import EmptyStatePage from './pages/EmptyState.vue'
import ExpandPage from './pages/Expand.vue'
import FlexHeight from './pages/FlexHeight.vue'
import GroupHeaderPage from './pages/GroupHeader.vue'
import HideHeaderPage from './pages/HideHeader.vue'
import MinHeightPage from './pages/MinHeight.vue'
import RowDragPage from './pages/RowDrag.vue'
import ScrollToPage from './pages/ScrollTo.vue'
import SelectionMultiplePage from './pages/SelectionMultiple.vue'
import SelectionSinglePage from './pages/SelectionSingle.vue'
import ShowLine from './pages/ShowLine.vue'
import SpanPage from './pages/Span.vue'
import SummaryPage from './pages/Summary.vue'
import ThemeOverridePage from './pages/ThemeOverride.vue'
import TreePage from './pages/Tree.vue'
import TreeDragPage from './pages/TreeDrag.vue'

// demo 页面路由表：hash 路径 -> 页面组件 + 导航文案
const routes = [
  { path: '/default', label: '基础表格', component: DefaultPage },
  { path: '/column-fixed', label: '列固定', component: ColumnFixedPage },
  { path: '/span', label: '合并单元格', component: SpanPage },
  { path: '/column-resize', label: '列宽拖拽', component: ColumnResizePage },
  { path: '/cross-hover', label: '十字高亮', component: CrossHoverPage },
  { path: '/selection-single', label: '行单选', component: SelectionSinglePage },
  { path: '/selection-multiple', label: '行多选', component: SelectionMultiplePage },
  { path: '/group-header', label: '表头分组', component: GroupHeaderPage },
  { path: '/expand', label: '行展开', component: ExpandPage },
  { path: '/summary', label: '总结栏', component: SummaryPage },
  { path: '/theme-override', label: '主题覆盖', component: ThemeOverridePage },
  { path: '/auto-scroll', label: '自动滚动', component: AutoScrollPage },
  { path: '/big-data', label: '大数据表格', component: BigDataPage },
  { path: '/flex-height', label: '自适应高度', component: FlexHeight },
  { path: '/show-line', label: '延伸线', component: ShowLine },
  { path: '/min-height', label: '最小高度', component: MinHeightPage },
  { path: '/row-drag', label: '行拖拽', component: RowDragPage },
  { path: '/scroll-to', label: 'scrollTo 方法', component: ScrollToPage },
  { path: '/tree-drag', label: '树形拖拽', component: TreeDragPage },
  { path: '/hide-header', label: '隐藏表头', component: HideHeaderPage },
  { path: '/empty-state', label: '空表状态', component: EmptyStatePage },
  { path: '/tree', label: '树形表格', component: TreePage },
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
  flex-wrap: wrap;
}

.demo__content {
  flex: 1;
  padding: 10px;
  min-height: 0;
  overflow: scroll;
}
</style>
