<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { computed, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  task: string
  owner: string
  priority: '高' | '中' | '低'
  deadline: string
  progress: number
}

const owners = ['张伟', '李娜', '王芳', '刘洋', '陈静']
const tasks = [
  '重构滚动条样式',
  '补齐虚拟滚动单测',
  '优化首屏渲染耗时',
  '修复拖拽边界问题',
  '编写组件文档',
  '整理发布流程',
  '评审合并单元格布局',
  '接入暗色主题变量',
  '处理无障碍标注',
  '升级构建工具链',
]

const rows = ref<Row[]>(
  Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    task: tasks[index % tasks.length]!,
    owner: owners[index % owners.length]!,
    priority: index % 3 === 0 ? '高' : index % 3 === 1 ? '中' : '低',
    deadline: `2026-09-${String((index % 28) + 1).padStart(2, '0')}`,
    progress: (index * 17) % 101,
  })),
)

// 行多选：默认选中前两条
const checkedRowKeys = ref<number[]>([1, 2])

const checkedRows = computed(() =>
  rows.value.filter(row => checkedRowKeys.value.includes(row.id)),
)

const columns: DataTableColumns<Row> = [
  { type: 'selection', multiple: true, width: 48 },
  { type: 'index', title: '#', width: 60 },
  { title: '任务', key: 'task', width: 220 },
  { title: '负责人', key: 'owner', width: 100 },
  { title: '优先级', key: 'priority', width: 90, align: 'center' },
  { title: '截止日期', key: 'deadline', width: 120 },
  {
    title: '进度',
    key: 'progress',
    width: 160,
    render: row => `${row.progress}%`,
  },
]
</script>

<template>
  <div>
    <p class="hint">
      多选模式，已选 {{ checkedRowKeys.length }} 项：
    </p>
    <div class="chip-list">
      <span v-for="row in checkedRows" :key="row.id" class="chip">
        {{ row.task }}
      </span>
    </div>
    <DataTable
      v-model:data="rows"
      v-model:checked-row-keys="checkedRowKeys"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="400"
      :single-line="false"
      striped
    />
  </div>
</template>

<style scoped>
.hint {
  margin: 0 0 10px;
  color: #888;
  font-size: 13px;
}

.chip-list {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.chip {
  display: inline-block;
  padding: 1px 8px;
  border: 1px solid #91caff;
  border-radius: 10px;
  background: #e6f4ff;
  color: #1677ff;
  font-size: 12px;
}
</style>
