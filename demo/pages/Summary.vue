<script setup lang="ts">
import type { DataTableColumns, DataTableCreateSummary, DataTableSummaryRow, DataTableSummaryRowData } from '../../src/index'
import { computed, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  region: string
  product: string
  sales: number
  amount: number
}

// 固定 mock 数据：4 区域 × 3 产品
const rows = ref<Row[]>([
  { id: 1, region: '华东', product: '机械键盘', sales: 320, amount: 112000 },
  { id: 2, region: '华东', product: '无线鼠标', sales: 540, amount: 64800 },
  { id: 3, region: '华东', product: '显示器', sales: 130, amount: 195000 },
  { id: 4, region: '华北', product: '机械键盘', sales: 280, amount: 98000 },
  { id: 5, region: '华北', product: '无线鼠标', sales: 460, amount: 55200 },
  { id: 6, region: '华北', product: '显示器', sales: 105, amount: 157500 },
  { id: 7, region: '华南', product: '机械键盘', sales: 410, amount: 143500 },
  { id: 8, region: '华南', product: '无线鼠标', sales: 620, amount: 74400 },
  { id: 9, region: '华南', product: '显示器', sales: 150, amount: 225000 },
  { id: 10, region: '西南', product: '机械键盘', sales: 190, amount: 66500 },
  { id: 11, region: '西南', product: '无线鼠标', sales: 350, amount: 42000 },
  { id: 12, region: '西南', product: '显示器', sales: 72, amount: 108000 },
])

const columns: DataTableColumns<Row> = [
  { title: '区域', key: 'region', width: 100 },
  { title: '产品', key: 'product', width: 140 },
  { title: '销量', key: 'sales', width: 110, align: 'right' },
  { title: '金额', key: 'amount', width: 140, align: 'right' },
]

const totalSales = computed(() => rows.value.reduce((sum, row) => sum + row.sales, 0))
const totalAmount = computed(() => rows.value.reduce((sum, row) => sum + row.amount, 0))
const avgAmount = computed(() => Math.round(totalAmount.value / rows.value.length))

/** 合计行的单元格配置（跨前两列 + 销量/金额汇总） */
function totalCells(label: string): DataTableSummaryRowData {
  return {
    region: {
      value: label,
      colSpan: 2,
      style: { textAlign: 'center', fontWeight: 'bold', color: '#1677ff' },
    },
    sales: {
      value: totalSales.value.toLocaleString(),
      style: { fontWeight: 'bold' },
    },
    amount: {
      value: `¥ ${totalAmount.value.toLocaleString()}`,
      style: { fontWeight: 'bold', color: '#1677ff' },
    },
  }
}

// 1. 普通汇总：默认 bottom，跟随内容滚动
const summaryNormal: DataTableCreateSummary<Row> = () => [
  {
    key: 'total',
    cells: totalCells('合计'),
  },
]

// 2. 固定底部汇总：数据区滚动时合计始终可见
const summaryFixedBottom: DataTableCreateSummary<Row> = () => [
  {
    key: 'total',
    position: 'fixed-bottom',
    cells: totalCells('合计（固定底部）'),
  },
]

// 3. 固定顶部汇总：表头下方固定一行统计
const summaryFixedTop: DataTableCreateSummary<Row> = () => [
  {
    key: 'total',
    position: 'fixed-top',
    cells: totalCells('合计（固定顶部）'),
  },
]

// 4. 多行自定义汇总：顶部统计 + 底部合计/平均值，含跨列与独立样式
const summaryMultiple: DataTableCreateSummary<Row> = (tableData): DataTableSummaryRow[] => [
  {
    key: 'top-count',
    position: 'top',
    cells: {
      region: {
        value: `共 ${tableData.length} 条记录`,
        colSpan: 4,
        style: { textAlign: 'left', color: '#888', fontStyle: 'italic' },
      },
    },
  },
  {
    key: 'top-peak',
    position: 'top',
    cells: {
      region: {
        value: '峰值',
        colSpan: 2,
        style: { textAlign: 'center', fontWeight: 'bold' },
      },
      sales: {
        value: Math.max(...tableData.map(row => row.sales)).toLocaleString(),
        style: { fontWeight: 'bold', color: '#d03050' },
      },
      amount: {
        value: `¥ ${Math.max(...tableData.map(row => row.amount)).toLocaleString()}`,
        style: { fontWeight: 'bold', color: '#d03050' },
      },
    },
  },
  {
    key: 'bottom-total',
    cells: totalCells('合计'),
  },
  {
    key: 'bottom-avg',
    cells: {
      region: {
        value: '平均金额',
        colSpan: 2,
        style: { textAlign: 'center', color: '#555' },
      },
      sales: {
        value: '—',
        style: { color: '#bbb' },
      },
      amount: {
        value: `¥ ${avgAmount.value.toLocaleString()}`,
        style: { color: '#555' },
      },
    },
  },
]
</script>

<template>
  <div class="summary-demo">
    <section>
      <h3 class="title">
        1. 普通汇总（不固定，随内容滚动）
      </h3>
      <DataTable
        v-model:data="rows"
        :columns="columns"
        :row-key="(row: Row) => row.id"
        :summary="summaryNormal"
        :bordered="true"
        :max-height="220"
        :single-line="false"
      />
    </section>

    <section>
      <h3 class="title">
        2. 固定底部汇总
      </h3>
      <DataTable
        v-model:data="rows"
        :columns="columns"
        :row-key="(row: Row) => row.id"
        :summary="summaryFixedBottom"
        :bordered="true"
        :max-height="220"
        :single-line="false"
      />
    </section>

    <section>
      <h3 class="title">
        3. 固定顶部汇总
      </h3>
      <DataTable
        v-model:data="rows"
        :columns="columns"
        :row-key="(row: Row) => row.id"
        :summary="summaryFixedTop"
        :bordered="true"
        :max-height="220"
        :single-line="false"
      />
    </section>

    <section>
      <h3 class="title">
        4. 多行自定义汇总（顶部统计 + 底部合计/平均）
      </h3>
      <DataTable
        v-model:data="rows"
        :columns="columns"
        :row-key="(row: Row) => row.id"
        :summary="summaryMultiple"
        :bordered="true"
        :max-height="240"
        :single-line="false"
      />
    </section>
  </div>
</template>

<style scoped>
.summary-demo {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: #333;
}
</style>
