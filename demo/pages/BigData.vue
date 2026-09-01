<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  status: string
  children?: Row[]
  [key: string]: unknown
}

// 3 万行 × 200 列 树形表：
// 300 个根节点，每个根挂 99 个子节点（共 30000 行）
const ROOT_COUNT = 300
const CHILD_PER_ROOT = 9
const COLUMN_COUNT = 200

function makeRow(id: number, isRoot: boolean): Row {
  const row: Row = {
    id,
    name: isRoot ? `根节点 ${id + 1}` : `子节点 ${id + 1}`,
    status: id % 5 === 0 ? '已完成' : id % 5 === 1 ? '进行中' : '待处理',
  }
  for (let col = 0; col < COLUMN_COUNT; col++)
    row[`c${col}`] = id % (97 + col)
  return row
}

const rows = ref<Row[]>([])
for (let root = 0; root < ROOT_COUNT; root++) {
  const parentId = root * (CHILD_PER_ROOT + 1)
  const parent = makeRow(parentId, true)
  parent.children = Array.from({ length: CHILD_PER_ROOT }, (_, childIndex) =>
    makeRow(parentId + childIndex + 1, false),)
  rows.value.push(parent)
}

const columns: DataTableColumns<Row> = [
  { type: 'index', title: '#', width: 60, fixed: 'left' },
  { title: '名称', key: 'name', width: 180, fixed: 'left', tree: true },
  { title: '状态', key: 'status', width: 100, fixed: 'left' },
  ...Array.from({ length: COLUMN_COUNT }, (_, index) => ({
    title: `列 ${index}`,
    key: `c${index}`,
    width: 120,
    render: (row: Row) => String(row[`c${index}`]),
  })),
]
</script>

<template>
  <div class="big-data">
    <p class="hint">
      3 万行（300 根 × 9 子） × 200 列 · 树形结构 · flex-height 自适应高度 ·
      纵向/横向虚拟滚动自动开启
    </p>
    <div class="table-wrap">
      <DataTable
        v-model:data="rows"
        :columns="columns"
        :row-key="(row: Row) => row.id"
        :bordered="true"
        :single-line="false"
        striped
        flex-height
        default-expand-all
      />
    </div>
  </div>
</template>

<style scoped>
.big-data {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.hint {
  margin: 0 0 10px;
  color: #888;
  font-size: 13px;
}

.table-wrap {
  flex: 1;
  min-height: 0;
}
</style>
