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

// 空表：无数据，仅有表头
const rows = ref<Row[]>([])

const columns: DataTableColumns<Row> = [
  { title: '姓名', key: 'name', width: 110 },
  { title: '部门', key: 'dept', width: 120 },
  { title: '岗位', key: 'title', width: 100 },
  { title: '月薪', key: 'salary', width: 120, align: 'right' },
]

// 演示「加载数据」让空态切换为有数据（可选）
function loadData(): void {
  const names = ['张伟', '李娜', '王芳', '刘洋', '陈静']
  const depts = ['研发部', '产品部', '设计部', '市场部', '运营部']
  rows.value = names.map((name, index) => ({
    id: index + 1,
    name,
    dept: depts[index]!,
    title: index === 0 ? '组长' : '组员',
    salary: 9000 + index * 1200,
  }))
}

function clearData(): void {
  rows.value = []
}
</script>

<template>
  <div>
    <div class="toolbar">
      <button class="toolbar__btn" @click="loadData">
        加载数据
      </button>
      <button class="toolbar__btn toolbar__btn--plain" @click="clearData">
        清空数据
      </button>
      <span class="status">当前 {{ rows.length }} 条数据</span>
    </div>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :min-height="240"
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

.toolbar__btn {
  padding: 4px 14px;
  border: 1px solid #1677ff;
  border-radius: 4px;
  background: #1677ff;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}

.toolbar__btn--plain {
  border-color: #d9d9d9;
  background: #fff;
  color: #555;
}

.status {
  font-size: 13px;
  color: #888;
}
</style>
