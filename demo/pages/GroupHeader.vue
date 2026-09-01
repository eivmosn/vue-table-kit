<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  age: number
  city: string
  q1: number
  q2: number
  q3: number
  q4: number
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏']
const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都']

const rows = ref<Row[]>(
  Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    name: names[index % names.length]!,
    age: 22 + (index % 18),
    city: cities[index % cities.length]!,
    q1: 60 + ((index * 13) % 41),
    q2: 60 + ((index * 17) % 41),
    q3: 60 + ((index * 19) % 41),
    q4: 60 + ((index * 23) % 41),
  })),
)

// 表头分组：基本信息 / 季度绩效 两个分组
const columns: DataTableColumns<Row> = [
  {
    title: '基本信息',
    key: 'basic',
    children: [
      { title: '姓名', key: 'name', width: 100 },
      { title: '年龄', key: 'age', width: 80, align: 'center' },
      { title: '城市', key: 'city', width: 110 },
    ],
  },
  {
    title: '季度绩效',
    key: 'performance',
    children: [
      { title: 'Q1', key: 'q1', width: 90, align: 'right' },
      { title: 'Q2', key: 'q2', width: 90, align: 'right' },
      { title: 'Q3', key: 'q3', width: 90, align: 'right' },
      { title: 'Q4', key: 'q4', width: 90, align: 'right' },
    ],
  },
]
</script>

<template>
  <div>
    <p class="hint">
      多级表头：列按「基本信息 / 季度绩效」分组
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="380"
      :single-line="false"
      striped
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
