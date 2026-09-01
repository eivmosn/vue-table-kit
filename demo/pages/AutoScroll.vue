<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { computed, reactive, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  title: string
  category: string
  heat: number
  updatedAt: string
}

const titles = [
  'Vue 3.5 响应式性能优化实战',
  '虚拟滚动表格的渲染策略',
  'CSS 容器查询入门',
  'TypeScript 类型体操技巧',
  '前端监控体系搭建',
  '微前端架构演进之路',
  'Rolldown 构建引擎解读',
  '暗色主题设计规范',
  '组件库 API 设计心得',
  '表格大数据渲染方案对比',
  'React 19 新特性一览',
  '前端工程化最佳实践',
  '浏览器渲染原理精讲',
  '性能优化之防抖节流',
  '拖拽交互实现细节',
  '表单校验框架设计',
  'SSR 渲染优化指南',
  '国际化方案落地实践',
  '动画库性能对比',
  '状态管理选型思考',
  '组件测试策略',
  '无障碍访问适配',
  '低代码平台设计',
  '图表可视化选型',
  'Node 服务端优化',
  '打包体积优化实践',
  '代码分割策略',
  '字体加载优化',
  '图片懒加载方案',
  'Web 安全实践',
]
const categories = ['前端', '架构', '工程化', '性能', '设计']

const rows = ref<Row[]>(
  Array.from({ length: 30 }, (_, index) => ({
    id: index + 1,
    title: titles[index]!,
    category: categories[index % categories.length]!,
    heat: Math.floor((index * 137) % 10000) + 100,
    updatedAt: `2026-09-${String((index % 28) + 1).padStart(2, '0')}`,
  })),
)

const columns: DataTableColumns<Row> = [
  { type: 'index', title: '#', width: 60 },
  { title: '标题', key: 'title', width: 300 },
  { title: '分类', key: 'category', width: 100 },
  { title: '热度', key: 'heat', width: 100, align: 'right' },
  { title: '更新时间', key: 'updatedAt', width: 120 },
]

const speedOptions = [2, 20, 50, 120, 240]

// 自动滚动配置：speed 为每秒滚动像素数，数值越大越快。
// 注意：speed 表示「每秒滚动的像素数」，是按速度而非间隔理解——
// 值越小滚动越慢。当 speed 小于帧率对应的每帧位移（如 1px/s 在 60fps 下
// 每帧只有约 0.017px）时，肉眼几乎看不出滚动，看起来就像「没动」。
// 实现上小数位移会累积到满 1px 才真正滚动，因此极小值也会持续滚动，
// 只是极慢。预设里放了 2px/s 便于直观感受这一现象。
const autoScroll = reactive<{ speed: number, loop: boolean, hoverable: boolean }>({
  speed: 50,
  loop: false,
  hoverable: true,
})

const statusText = computed(() =>
  `${autoScroll.speed}px/s · ${autoScroll.loop ? '循环' : '滚到底停止'} · ${autoScroll.hoverable ? '悬停暂停' : '悬停不暂停'}`,
)

const speedHint = computed(() => {
  const framesPerSecond = 60
  const pxPerFrame = autoScroll.speed / framesPerSecond
  if (autoScroll.speed < 5) {
    return `当前 ${autoScroll.speed}px/s：60fps 下每帧仅 ${pxPerFrame.toFixed(3)}px，累积约 ${(5 / autoScroll.speed).toFixed(1)} 秒才滚动 5px，肉眼几乎不可见，属于正常现象（不是停止滚动）`
  }
  if (autoScroll.speed < 30) {
    return `当前 ${autoScroll.speed}px/s：滚动缓慢但可感知（每帧约 ${pxPerFrame.toFixed(2)}px）`
  }
  return `当前 ${autoScroll.speed}px/s：每帧约 ${pxPerFrame.toFixed(2)}px，滚动流畅`
})
</script>

<template>
  <div>
    <div class="toolbar">
      <span class="label">速度</span>
      <button
        v-for="speed in speedOptions"
        :key="speed"
        class="speed-btn"
        :class="{ 'speed-btn--active': autoScroll.speed === speed }"
        @click="autoScroll.speed = speed"
      >
        {{ speed }}px/s
      </button>
      <label class="toggle">
        <input v-model="autoScroll.loop" type="checkbox">
        循环滚动
      </label>
      <label class="toggle">
        <input v-model="autoScroll.hoverable" type="checkbox">
        悬停暂停
      </label>
      <span class="status">{{ statusText }}</span>
    </div>
    <p class="speed-hint">
      {{ speedHint }}
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :auto-scroll="autoScroll"
      :bordered="true"
      :max-height="360"
      :single-line="false"
      striped
    />
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.label {
  font-size: 13px;
  color: #888;
}

.speed-btn {
  padding: 3px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background: #fff;
  color: #555;
  font-size: 13px;
  cursor: pointer;
}

.speed-btn--active {
  border-color: #1677ff;
  color: #1677ff;
  background: #e6f4ff;
}

.toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #555;
  cursor: pointer;
}

.status {
  font-size: 13px;
  color: #1677ff;
}

.speed-hint {
  margin: 0 0 10px;
  padding: 8px 12px;
  border-radius: 4px;
  background: #fffbe6;
  border: 1px solid #ffe58f;
  color: #8c6d1f;
  font-size: 13px;
}
</style>
