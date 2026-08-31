<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  owner: string
  progress: number
  children?: Row[]
}

let nextId = 1

function makeChild(parentId: number, count: number): Row[] {
  return Array.from({ length: count }, (_, index) => {
    const id = nextId++
    return {
      id,
      name: `子任务 ${parentId}-${index + 1}`,
      owner: ['张伟', '李娜', '王芳'][index % 3]!,
      progress: (index * 23 + parentId * 7) % 101,
      children: index === 0
        ? [
            {
              id: nextId++,
              name: `子任务 ${id}-1`,
              owner: '陈静',
              progress: 42,
            },
          ]
        : undefined,
    }
  })
}

const rows = ref<Row[]>(
  Array.from({ length: 5 }, (_, index) => {
    const id = nextId++
    return {
      id,
      name: `任务 ${index + 1}`,
      owner: ['张伟', '李娜', '王芳', '刘洋', '陈静'][index]!,
      progress: (index * 17) % 101,
      children: makeChild(id, index === 2 ? 4 : 2),
    }
  }),
)

const columns: DataTableColumns<Row> = [
  {
    type: 'index',
    title: '#',
    width: 60,
    draggable: true,
    draggableText: row => `移动 ${row.name}`,
  },
  { title: '任务名称', key: 'name', width: 180, tree: true },
  { title: '负责人', key: 'owner', width: 100 },
  { title: '进度', key: 'progress', width: 100, align: 'right' },
]
</script>

<template>
  <div>
    <p class="hint">
      树形拖拽：拖到节点上/下沿为「前/后插入」，拖到节点中间为「移入子级」（inside）
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      default-expand-all
      :bordered="true"
      :max-height="420"
      :single-line="false"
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
