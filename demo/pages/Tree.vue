<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  members: number
  budget: number
  children?: Row[]
}

const depts = ['研发部', '产品部', '设计部', '市场部', '运营部']
const roles = ['前端组', '后端组', '测试组', '数据组', '算法组']

let nextId = 1

function makeChild(parentId: number): Row[] {
  return Array.from({ length: 3 }, (_, i) => ({
    id: nextId++,
    name: `${randomItem(roles)} ${parentId}-${i + 1}`,
    dept: randomItem(depts),
    members: Math.floor(Math.random() * 20) + 3,
    budget: Math.floor(Math.random() * 100) + 10,
  }))
}

function randomItem<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!
}

function makeRow(index: number): Row {
  const id = nextId++
  return {
    id,
    name: `${randomItem(depts)} ${index + 1}`,
    dept: randomItem(depts),
    members: Math.floor(Math.random() * 50) + 10,
    budget: Math.floor(Math.random() * 500) + 100,
    children: makeChild(id),
  }
}

// 随机 8 条根节点，每条带 3 个子节点
const rows = ref<Row[]>(Array.from({ length: 8 }, (_, index) => makeRow(index)))

const columns: DataTableColumns<Row> = [
  { title: '名称', key: 'name', width: 200, tree: true },
  { title: '部门', key: 'dept', width: 120 },
  { title: '人数', key: 'members', width: 100, align: 'center' },
  { title: '预算(万)', key: 'budget', width: 120, align: 'right' },
]
</script>

<template>
  <div>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      default-expand-all
      bordered
      :max-height="480"
      :single-line="false"
      :single-column="false"
    />
  </div>
</template>

<style scoped>

</style>
