<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  position: string
  phone: string
  email: string
  address: string
  joinedAt: string
}

const depts = ['研发部', '产品部', '设计部', '市场部']
const positions = ['工程师', '经理', '专员', '实习生']
const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏', '周杰', '吴倩']

const rows = ref<Row[]>(
  Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    name: names[index % names.length]!,
    dept: depts[index % depts.length]!,
    position: positions[index % positions.length]!,
    phone: `13${String(800000000 + index * 137).slice(0, 9)}`,
    email: `user${index + 1}@example.com`,
    address: `${['北京', '上海', '广州', '深圳'][index % 4]}市朝阳区某某路 ${index + 1} 号`,
    joinedAt: `202${(index % 6) + 1}-0${(index % 9) + 1}-1${index % 9}`,
  })),
)

const columns: DataTableColumns<Row> = [
  { title: '姓名', key: 'name', width: 100, resizable: true },
  {
    title: '部门',
    key: 'dept',
    width: 120,
    resizable: true,
    minWidth: 80,
    maxWidth: 200,
  },
  { title: '职位', key: 'position', width: 110, resizable: true },
  { title: '手机号', key: 'phone', width: 160, resizable: true },
  { title: '邮箱', key: 'email', width: 220, resizable: true, ellipsis: true },
  {
    title: '住址',
    key: 'address',
    width: 300,
    resizable: true,
    minWidth: 160,
    ellipsis: true,
  },
  { title: '入职时间', key: 'joinedAt', width: 130, resizable: true },
]
</script>

<template>
  <div>
    <p class="hint">
      拖动表头单元格右侧边缘调整列宽（部分列带最小/最大宽度限制）
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="420"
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
