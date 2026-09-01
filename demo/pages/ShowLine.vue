<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { DataTableColumns, DataTableCreateSummary, DataTableSummaryRowData } from '../../src/index'
import { computed, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  age: number
  city: string
  status: 'success' | 'warning' | 'error' | 'info'
  tags: string
  score: number
  createdAt: string
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏']
const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '西安']

function randomItem<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!
}

function makeRow(index: number): Row {
  return {
    id: index + 1,
    name: randomItem(names),
    age: Math.floor(Math.random() * 40) + 18,
    city: randomItem(cities),
    status: randomItem(['success', 'warning', 'error', 'info'] as const),
    tags: '123',
    score: Math.floor(Math.random() * 100),
    createdAt: `2026-08-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`,
  }
}

// 随机 20 条数据
const rows = ref<Row[]>(Array.from({ length: 12 }, (_, index) => makeRow(index)))

const columns: DataTableColumns<Row> = [
  { title: '姓名', key: 'name', width: 120, fixed: 'left' },
  { title: '年龄', key: 'age', width: 80, align: 'center' },
  { title: '城市', key: 'city', width: 120 },
  {
    title: '状态',
    key: 'status',
    width: 100,
    align: 'center',
  },
  {
    title: '标签',
    key: 'tags',
    width: 200,
  },
  { title: '分数', key: 'score', width: 100, align: 'right' },
  { title: '创建时间', key: 'createdAt', width: 140, fixed: 'right' },
]

const totalScores = computed(() => rows.value.reduce((sum, row) => sum + row.score, 0))
const averageScores = computed(() => {
  const total = rows.value.reduce((sum, row) => sum + row.score, 0)
  // 防止 rows 为空时除以 0 得到 NaN
  return rows.value.length ? total / rows.value.length : 0
})

function totalCells(label: string, value: VNodeChild): DataTableSummaryRowData {
  return {
    name: {
      value: label,
      style: { textAlign: 'center', fontWeight: 'bold', color: '#1677ff' },
    },
    score: {
      value,
      style: { fontWeight: 'bold' },
    }
  }
}

const summaryFixedBottom: DataTableCreateSummary<Row> = () => [
  {
    key: 'total',
    position: 'fixed-bottom',
    cells: totalCells('合计', totalScores.value.toLocaleString()),
  },
  {
    key: 'average',
    position: 'fixed-bottom',
    cells: totalCells('平均', averageScores.value.toLocaleString()),
  },
]
</script>

<template>
  <div style="height: 100%">
    <p class="hint">
      列固定后实现对应字段的延伸线 特殊布局
      <br>
      show-line 属性必须配合固定列 fixed 属性一起使用
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :single-line="false"
      :single-column="false"
      striped
      :show-line="['name', 'createdAt']"
      :min-height="600"
      :summary="summaryFixedBottom"
    />
  </div>
</template>

<style scoped>
.hint {
  margin: 0;
  color: #666;
  font-size: 13px;
  margin-bottom: 10px;
}
</style>
