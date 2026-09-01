<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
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
const rows = ref<Row[]>(Array.from({ length: 22 }, (_, index) => makeRow(index)))

const columns: DataTableColumns<Row> = [
  { title: '姓名', key: 'name', width: 120 },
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
  { title: '创建时间', key: 'createdAt', width: 140 },
]
</script>

<template>
  <div>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="380"
      :single-line="false"
      :single-column="false"
      striped
      :theme-overrides="{
        light: {
          tdColorHover: '#e6f7ff',
        },
      }"
    />
  </div>
</template>

<style scoped>

</style>
