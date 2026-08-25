<script setup lang="ts">
import type { DataTableColumns, DataTableThemeOverrides } from './data-table'
import { h, ref } from 'vue'
import { DataTable } from './data-table'

interface Row {
  id: number
  name: string
  status: '运行中' | '已停止' | '告警'
  owner: string
  amount: number
  updatedAt: string
}

const loading = ref(false)
const darkMode = ref(false)
const checkedRowKeys = ref<number[]>([2])
const expandedRowKeys = ref<number[]>([])
const rows = ref<Row[]>(Array.from({ length: 5 }, (_, index) => ({
  id: index + 1,
  name: `数据任务 ${String(index + 1).padStart(3, '0')}`,
  status: index % 7 === 0 ? '告警' : index % 4 === 0 ? '已停止' : '运行中',
  owner: ['Alice', 'Bob', 'Carol', 'Dora'][index % 4],
  amount: (index + 1) * 1250,
  updatedAt: `2026-08-${String((index % 24) + 1).padStart(2, '0')}`
})))

const columns: DataTableColumns<Row> = [
  { type: 'selection', fixed: 'left', multiple: false },
  { type: 'index', title: '#', width: 56, fixed: 'left', draggable: true },
  { title: '任务名称', key: 'name', width: 220, ellipsis: { tooltip: true }, resizable: true },
  {
    title: '状态',
    key: 'status',
    width: 120,
    align: 'center',
    render: row => h('span', { class: 'table-tag', 'data-tone': row.status === '运行中' ? 'success' : row.status === '告警' ? 'warning' : 'neutral' }, row.status)
  },
  { title: '负责人', key: 'owner', width: 140 },
  { title: '金额', key: 'amount', width: 140, align: 'right', render: row => `¥ ${row.amount.toLocaleString()}` },
  { title: '更新时间', key: 'updatedAt', width: 160, fixed: 'right' }
]

const tableProps = {
  striped: true,
  singleLine: false,
  flexHeight: true,
  summary: (pageData: Row[]) => ({
    amount: {
      value: `合计 ¥ ${pageData.reduce((sum: number, row: Row) => sum + row.amount, 0).toLocaleString()}`,
    }
  })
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
</script>

<template>
  <main class="page-shell demo-flex">
    <header class="page-header">
      <button class="table-button" @click="toggleLoading">
        测试加载态
      </button>
      <button class="table-button" @click="darkMode = !darkMode">
        切换到 {{ darkMode ? 'Light' : 'Dark' }}
      </button>
    </header>
    <section class="table-card demo-flex-fill">
      <DataTable
        class="demo-flex-table"
        v-bind="tableProps"
        v-model:checked-row-keys="checkedRowKeys"
        v-model:expanded-row-keys="expandedRowKeys"
        v-model:data="rows"
        :theme-overrides="tableThemeOverrides"
        :dark="darkMode"
        :columns="columns"
        :loading="loading"
        :editable="true"
        edit-mode="row"
        summary-fixed
        :row-key="(row: Row) => row.id"
        @row-click="({ rowData }) => console.log('row-click', rowData)"
        @cell-click="({ rowData, column }) => console.log('cell-click', rowData, column)"
      >
        <template #owner="{ rowData, isEditing, editFocusRef }">
          <input v-if="isEditing" :ref="editFocusRef" v-model="rowData.owner">
          <div v-else>
            {{ rowData.owner }}
          </div>
        </template>
      </DataTable>
    </section>
  </main>
</template>

<style scoped>
.demo-flex {
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.demo-flex-fill {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.demo-flex-table {
  flex: 1;
  min-height: 0;
}
</style>
