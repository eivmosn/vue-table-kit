<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  orderNo: string
  customer: string
  amount: number
  status: '待付款' | '待发货' | '已完成' | '已取消'
  createdAt: string
}

const customers = ['星辰科技', '蓝海贸易', '云图设计', '极客工坊', '未来传媒', '青藤教育']
const statuses = ['待付款', '待发货', '已完成', '已取消'] as const

const rows = ref<Row[]>(
  Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    orderNo: `SO-2026${String(81000 + index)}`,
    customer: customers[index % customers.length]!,
    amount: ((index % 8) + 2) * 350,
    status: statuses[index % statuses.length]!,
    createdAt: `2026-09-${String((index % 28) + 1).padStart(2, '0')}`,
  })),
)

const columns: DataTableColumns<Row> = [
  { title: '订单号', key: 'orderNo', width: 150 },
  { title: '客户', key: 'customer', width: 140 },
  { title: '金额', key: 'amount', width: 110, align: 'right' },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 130 },
]

// 表头显示开关
const showHeader = ref(true)
</script>

<template>
  <div>
    <div class="toolbar">
      <button class="toggle-btn" @click="showHeader = !showHeader">
        {{ showHeader ? '隐藏表头' : '显示表头' }}
      </button>
      <span class="status">当前：{{ showHeader ? '表头可见' : '表头已隐藏' }}</span>
    </div>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :show-header="showHeader"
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
  margin-bottom: 10px;
}

.toggle-btn {
  padding: 4px 14px;
  border: 1px solid #1677ff;
  border-radius: 4px;
  background: #1677ff;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}

.status {
  font-size: 13px;
  color: #888;
}
</style>
