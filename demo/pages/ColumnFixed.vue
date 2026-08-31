<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  orderNo: string
  customer: string
  product: string
  category: string
  quantity: number
  price: number
  discount: string
  status: '待付款' | '待发货' | '运输中' | '已完成' | '已取消'
  channel: string
  salesperson: string
  createdAt: string
  remark: string
}

const statuses = ['待付款', '待发货', '运输中', '已完成', '已取消'] as const
const products = ['机械键盘', '无线鼠标', '显示器', '笔记本支架', '扩展坞', '摄像头', '降噪耳机', '移动硬盘']
const customers = ['星辰科技', '蓝海贸易', '云图设计', '极客工坊', '未来传媒', '青藤教育', '启明医疗', '远航物流']
const channels = ['官网', '天猫', '京东', '拼多多', '线下门店']
const salespersons = ['王强', '李婷', '张敏', '陈浩', '刘洋', '杨雪']

const rows = ref<Row[]>(
  Array.from({ length: 16 }, (_, index) => ({
    id: index + 1,
    orderNo: `SO-2026${String(81000 + index)}`,
    customer: customers[index % customers.length]!,
    product: products[index % products.length]!,
    category: index % 2 === 0 ? '办公设备' : '数码配件',
    quantity: (index % 5) + 1,
    price: ((index % 8) + 3) * 99,
    discount: `${index % 3 === 0 ? 9 : 10} 折`,
    status: statuses[index % statuses.length]!,
    channel: channels[index % channels.length]!,
    salesperson: salespersons[index % salespersons.length]!,
    createdAt: `2026-08-${String((index % 27) + 1).padStart(2, '0')}`,
    remark: index % 4 === 0 ? '加急' : '—',
  })),
)

// 多列 + 左右固定，保证横向滚动出现
const columns: DataTableColumns<Row> = [
  { type: 'index', title: '#', width: 60, fixed: 'left' },
  { title: '订单号', key: 'orderNo', width: 150, fixed: 'left' },
  { title: '客户', key: 'customer', width: 140, fixed: 'left' },
  { title: '商品', key: 'product', width: 140 },
  { title: '分类', key: 'category', width: 120 },
  { title: '数量', key: 'quantity', width: 80, align: 'center' },
  { title: '单价', key: 'price', width: 100, align: 'right' },
  { title: '折扣', key: 'discount', width: 90, align: 'center' },
  { title: '状态', key: 'status', width: 110, align: 'center' },
  { title: '渠道', key: 'channel', width: 110 },
  { title: '销售', key: 'salesperson', width: 100 },
  { title: '创建时间', key: 'createdAt', width: 140 },
  { title: '备注', key: 'remark', width: 100, align: 'center', fixed: 'right' },
]
</script>

<template>
  <div>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="420"
      :single-line="false"
      striped
      :scroll-x="1500"
    />
  </div>
</template>

<style scoped>

</style>
