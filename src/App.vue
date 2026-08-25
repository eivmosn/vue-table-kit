<script setup lang="ts">
import type { ConditionalStyleRule, DataTableColumns, DataTableContextmenuParams, DataTableThemeOverrides } from './data-table'
import { h, ref } from 'vue'
import { DataTable } from './data-table'

interface Row {
  id: number
  name: string
  status: '运行中' | '已停止' | '告警'
  owner: string
  amount: number
  updatedAt: string
  children?: Row[]
}

const loading = ref(false)
const darkMode = ref(false)
const checkedRowKeys = ref<number[]>([2])
const expandedRowKeys = ref<number[]>([1])
const rows = ref<Row[]>(Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: `数据任务 ${String(index + 1).padStart(3, '0')}`,
  status: index % 7 === 0 ? '告警' : index % 4 === 0 ? '已停止' : '运行中',
  owner: ['Alice', 'Bob', 'Carol', 'Dora'][index % 4],
  amount: (index + 1) * 1250,
  updatedAt: `2026-08-${String((index % 24) + 1).padStart(2, '0')}`,
  children: index < 3
    ? [1, 2].map(child => ({
        id: (index + 1) * 100 + child,
        name: `子任务 ${index + 1}-${child}`,
        status: '运行中' as const,
        owner: 'Child',
        amount: child * 500,
        updatedAt: '2026-08-24'
      }))
    : undefined
})))

const columns: DataTableColumns<Row> = [
  { type: 'selection', fixed: 'left', multiple: false },
  { type: 'index', title: '#', width: 56, fixed: 'left', draggable: true },
  { title: '任务名称', key: 'name', width: 220, resizable: true },
  {
    title: '状态',
    key: 'status',
    width: 120,
    align: 'center',
    render: row => h('span', { class: 'table-tag', 'data-tone': row.status === '运行中' ? 'success' : row.status === '告警' ? 'warning' : 'neutral' }, row.status)
  },
  { title: '负责人', key: 'owner', width: 140 },
  { title: '金额', key: 'amount', width: 140, align: 'right', render: row => `¥ ${row.amount.toLocaleString()}` },
  { title: '更新时间', key: 'updatedAt', width: 160, fixed: 'right' },
  // { title: '操作', key: 'actions', width: 120, fixed: 'right', render: row => h('button', { class: 'table-button', onClick: () => window.alert(`查看 ${row.name}`) }, '查看') }
]

const tableProps = {
  striped: true,
  // bordered: false,
  singleLine: false,
  // virtualScroll: true,
  // defaultExpandAll: true,
  summary: (pageData: Row[]) => ({
    amount: {
      value: `合计 ¥ ${pageData.reduce((sum: number, row: Row) => sum + row.amount, 0).toLocaleString()}`,
    }
  }),
  minHeight: 560,
  // maxHeight: 400
  showLine: ['index', 'updatedAt']
}

const tableThemeOverrides: DataTableThemeOverrides = {
  light: {
    borderColor: '#c8d3e6'
  },
  dark: {
    borderColor: '#4b5568',
  }
}

function toggleLoading(): void {
  loading.value = true
  window.setTimeout(() => { loading.value = false }, 800)
}

// 统一处理 header/cell/summary 三种区域的右键
function contextmenu(params: DataTableContextmenuParams): void {
  params.event.preventDefault()
}

// 条件样式：行/单元格/汇总 的逻辑变色
const conditionalStyles: ConditionalStyleRule<Row>[] = [
  // 单元格：金额 > 5000 时红底白字
  {
    scope: 'cell',
    columnKey: 'amount',
    match: ctx => (ctx.value ?? 0) > 5000,
    style: { backgroundColor: '#ffecec', color: '#d03050' }
  },
  // 整行：状态为「告警」时淡黄底
  {
    scope: 'row',
    match: ctx => ctx.rowData?.status === '告警',
    style: { backgroundColor: '#fff7e6' }
  },
  // 汇总：合计金额超过 30000 时加粗
  {
    scope: 'summary',
    columnKey: 'amount',
    match: ctx => (ctx.value ?? 0) > 30000,
    style: { fontWeight: 'bold', color: '#1677ff' }
  }
]
</script>

<template>
  <main class="page-shell">
    <header class="page-header">
      <button class="table-button" @click="toggleLoading">
        测试加载态
      </button>
      <button class="table-button" @click="darkMode = !darkMode">
        切换到 {{ darkMode ? 'Light' : 'Dark' }}
      </button>
    </header>
    <section class="table-card">
      <DataTable
        v-bind="tableProps"
        v-model:checked-row-keys="checkedRowKeys"
        v-model:expanded-row-keys="expandedRowKeys"
        v-model:data="rows"
        :conditional-styles="conditionalStyles"
        :theme-overrides="tableThemeOverrides"
        :columns="columns"
        :editable="true"
        edit-mode="row"
        summary-fixed
        :row-key="(row: Row) => row.id"
        @row-click="({ rowData }) => console.log('row-click', rowData)"
        @cell-click="({ rowData, column }) => console.log('cell-click', rowData, column)"
        @contextmenu="contextmenu"
      >
        <template #owner="{ rowData, isEditing, editFocusRef }">
          <input v-if="isEditing" :ref="editFocusRef" v-model="rowData.owner">
          <div v-else>
            {{ rowData.owner }}
          </div>
        </template>
        <template #name="{ rowData, isEditing, editFocusRef }">
          <input v-if="isEditing" :ref="editFocusRef" v-model="rowData.name" style="width: 100%;">
          <div v-else>
            {{ rowData.name }}
          </div>
        </template>
      </DataTable>
    </section>
  </main>
</template>
