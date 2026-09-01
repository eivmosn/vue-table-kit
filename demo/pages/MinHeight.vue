<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  title: string
  salary: number
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静']
const depts = ['研发部', '产品部', '设计部', '市场部', '运营部']

// 仅 5 条数据，内容高度低于 minHeight，由 minHeight 撑出底部空白
const rows = ref<Row[]>(
  Array.from({ length: 5 }, (_, index) => ({
    id: index + 1,
    name: names[index]!,
    dept: depts[index]!,
    title: index === 0 ? '组长' : '组员',
    salary: 9000 + index * 1200,
  })),
)

const columns: DataTableColumns<Row> = [
  { title: '姓名', key: 'name', width: 110 },
  { title: '部门', key: 'dept', width: 120 },
  { title: '岗位', key: 'title', width: 90, align: 'center' },
  { title: '月薪', key: 'salary', width: 130, align: 'right' },
]
</script>

<template>
  <div>
    <p class="hint">
      5 条数据 + min-height 300：内容未贴底，最后一行底部阴影应保留
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :min-height="300"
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
