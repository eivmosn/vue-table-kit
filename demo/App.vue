<script setup lang="ts">
import type { ConditionalStyleRule, DataTableColumns, DataTableContextmenuParams, DataTableSummaryRow, DataTableTagType, DataTableThemeOverrides } from '../src/data-table'
import { nextTick, ref, watch } from 'vue'
import { DataTable } from '../src/data-table'

interface Row {
  id: number
  name: string
  status: '1' | '2' | '3' | '4'
  tags: number[]
  owner: string
  amount: number
  updatedAt: string
  children?: Row[]
  [key: string]: any
}

const loading = ref(false)
const darkMode = ref(false)
const checkedRowKeys = ref<number[]>([2])
const expandedRowKeys = ref<number[]>([1])

// 精确测量单次展开/折叠的响应式+渲染耗时
watch(expandedRowKeys, async () => {
  const t0 = performance.now()
  await nextTick()
  const t1 = performance.now()
  await nextTick()
  const t2 = performance.now()
  console.warn(`[展开测量] 首次 flush ${Math.round(t1 - t0)}ms, 二次 flush ${Math.round(t2 - t1)}ms, 合计 ${Math.round(t2 - t0)}ms`)
  requestAnimationFrame(() => {
    console.warn(`[展开测量] +1 帧后总计 ${Math.round(performance.now() - t0)}ms`)
  })
})

function statusTagType(value: unknown): DataTableTagType {
  switch (String(value)) {
    case '1': return 'success'
    case '2': return 'warning'
    case '3': return 'error'
    case '4': return 'info'
    default: return 'default'
  }
}

// 性能验证：3 万行 × 200 列
const ROW_COUNT = 30000
const DATA_COLUMN_COUNT = 200

/** 生成一行数据，包含 200 个动态字段 c0..c199 */
function makeRow(index: number): Row {
  const base: Row = {
    id: index + 1,
    name: `数据任务 ${String(index + 1).padStart(5, '0')}`,
    status: String(index % 4 + 1) as Row['status'],
    tags: [1, 3, 4, 5],
    owner: ['Alice', 'Bob', 'Carol', 'Dora'][index % 4],
    amount: (index + 1) * 1250,
    updatedAt: `2026-08-${String((index % 24) + 1).padStart(2, '0')}`
  }
  for (let col = 0; col < DATA_COLUMN_COUNT; col++) {
    base[`c${col}`] = `列${col}值${index % 97}`
  }
  if (index < 3) {
    base.children = [1, 2].map(child => ({
      // 子节点 id 必须全局唯一、且不能与父节点 id（1..30000）冲突，否则
      // 表格以 id 作为 rowKey 时，子节点会覆盖同 id 的父节点，导致序号错乱。
      id: ROW_COUNT + (index + 1) * 100 + child,
      name: `子任务 ${index + 1}-${child}`,
      status: String((index + child) % 4 + 1) as Row['status'],
      tags: [1, 3, 4, 5],
      owner: 'Child',
      amount: child * 500,
      updatedAt: '2026-08-24'
    }))
  }
  return base
}

const rows = Array.from({ length: ROW_COUNT }, (_, index) => makeRow(index))

// 生成 200 个普通数据列（对应 c0..c199 字段）
const dataColumns: DataTableColumns<Row> = Array.from({ length: DATA_COLUMN_COUNT }, (_, i) => ({
  title: `数据列${i}`,
  key: `c${i}`,
  width: 120,
  resizable: i % 10 === 0
}))

const columns: DataTableColumns<Row> = [
  { type: 'index', title: '序号', fixed: 'left', draggable: true, draggableText(_, rowIndex) {
    return `${rowIndex}`
  }, },
  { type: 'selection', fixed: 'left', multiple: true },
  { title: '任务名称', key: 'name', width: 220, resizable: true },
  {
    title: '状态',
    key: 'status',
    width: 120,
    align: 'center',
    cellType: 'tag',
    cellTypeOptions: ({ value }) => ({
      label: '测试',
      type: statusTagType(value)
    })
  },
  {
    title: '标签',
    key: 'tags',
    width: 170,
    cellType: 'tag',
    cellTypeOptions: () => ({
      items: []
    }),
  },
  { title: '负责人', key: 'owner', width: 140 },
  { title: '金额', key: 'amount', width: 140, align: 'right', render: row => `¥ ${row.amount.toLocaleString()}` },
  // 中间填充 200 个普通数据列
  ...dataColumns,
  { title: '更新时间', key: 'updatedAt', width: 160, fixed: 'right' }
  // { title: '操作', key: 'actions', width: 120, fixed: 'right', render: row => h('button', { class: 'table-button', onClick: () => window.alert(`查看 ${row.name}`) }, '查看') }
]

const tableProps = {
  striped: false,
  bordered: true,
  singleLine: false,
  virtualScroll: true,
  // defaultExpandAll: true,
  // singleColumn: true,
  summary: (tableData: Row[]): DataTableSummaryRow[] => {
    // console.log(tableData)
    return [{
      key: 'total',
      position: 'fixed-bottom',
      cells: {
        selection: {
          value: '合计',
          colSpan: 2,
          style: {
            textAlign: 'center',
            color: '#1677ff',
          }
        },
        amount: {
          value: `¥ ${tableData.reduce((sum: number, row: Row) => sum + row.amount, 0).toLocaleString()}`,
          style: {
            textAlign: 'right',
            color: '#1677ff',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            overflow: 'hidden'
          }
        }
      }
    }]
  },
  // minHeight: 560,
  maxHeight: 460,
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
  window.setTimeout(() => {
    loading.value = false
  }, 800)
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
  // 整行：状态为「3」时淡黄底
  {
    scope: 'row',
    match: ctx => ctx.rowData?.status === '3',
    style: { backgroundColor: '#fff7e6' }
  },
  // 汇总：合计金额超过 30000 时加粗
  // {
  //   scope: 'summary',
  //   columnKey: 'amount',
  //   match: ctx => (ctx.value ?? 0) > 30000,
  //   style: { fontWeight: 'bold', color: '#1677ff' }
  // }
]

function loadMore() {
  console.warn('bottom')
}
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
        :row-key="(row: Row) => row.id"
        :dark="darkMode"
        :min-row-height="32"
        :indent="6"
        @contextmenu="contextmenu"
        @scroll-bottom="loadMore"
      >
        <template #status-editor="{ rowData }">
          <input v-model="rowData.status" style="width: 100%;">
        </template>
        <template #tags-editor>
          <select style="width: 100%;">
            <option value="dog">
              Dog
            </option>
            <option value="cat">
              Cat
            </option>
            <option value="hamster">
              Hamster
            </option>
            <option value="parrot">
              Parrot
            </option>
            <option value="spider">
              Spider
            </option>
            <option value="goldfish">
              Goldfish
            </option>
          </select>
        </template>
      </DataTable>
    </section>
  </main>
</template>
