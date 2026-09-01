<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  priority: '高' | '中' | '低'
  deadline: string
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏']
const depts = ['研发部', '产品部', '设计部', '市场部']

const rows = ref<Row[]>(
  Array.from({ length: 8 }, (_, index) => ({
    id: index + 1,
    name: names[index]!,
    dept: depts[index % depts.length]!,
    priority: index % 3 === 0 ? '高' : index % 3 === 1 ? '中' : '低',
    deadline: `2026-09-${String((index % 28) + 1).padStart(2, '0')}`,
  })),
)

const columns: DataTableColumns<Row> = [
  {
    type: 'index',
    title: '#',
    width: 60,
    draggable: true,
    // 拖拽胶囊文案：视觉行号（从 1 起）
    draggableText: (row, rowIndex) => `移动 ${row.name} 到第 ${rowIndex} 行`,
  },
  { title: '姓名', key: 'name', width: 110 },
  { title: '部门', key: 'dept', width: 110 },
  { title: '优先级', key: 'priority', width: 90, align: 'center' },
  { title: '截止日期', key: 'deadline', width: 120 },
]
</script>

<template>
  <div>
    <p class="hint">
      按住行首「#」列的拖拽把手上下移动行，胶囊展示目标行号
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="360"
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
</style>
