<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { computed, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  title: string
  salary: number
  status: '在职' | '试用' | '离职'
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏']
const depts = ['研发部', '产品部', '设计部', '市场部']

const rows = ref<Row[]>(
  Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    name: names[index % names.length]!,
    dept: depts[index % depts.length]!,
    title: index % 3 === 0 ? '组长' : '组员',
    salary: 8000 + index * 700,
    status: index % 5 === 4 ? '试用' : index % 7 === 6 ? '离职' : '在职',
  })),
)

// 行单选：multiple 为 false，checkedRowKeys 最多一个
const checkedRowKeys = ref<number[]>([])

const checkedRowName = computed(() => {
  const key = checkedRowKeys.value[0]
  const row = rows.value.find(item => item.id === key)
  return row ? `${row.name}（${row.dept}）` : '未选择'
})

const columns: DataTableColumns<Row> = [
  { type: 'selection', multiple: false, width: 48 },
  { title: '姓名', key: 'name', width: 110 },
  { title: '部门', key: 'dept', width: 110 },
  { title: '岗位', key: 'title', width: 90, align: 'center' },
  { title: '月薪', key: 'salary', width: 110, align: 'right' },
  { title: '状态', key: 'status', width: 90, align: 'center' },
]
</script>

<template>
  <div>
    <p class="hint">
      单选模式，当前选中：<strong>{{ checkedRowName }}</strong>
    </p>
    <DataTable
      v-model:data="rows"
      v-model:checked-row-keys="checkedRowKeys"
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

.hint strong {
  color: #1677ff;
}
</style>
