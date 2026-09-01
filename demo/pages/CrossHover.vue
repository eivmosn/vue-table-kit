<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  department: string
  role: string
  score: number
  status: string
}

const departments = ['研发部', '产品部', '设计部', '市场部']
const roles = ['工程师', '经理', '专员', '设计师']
const rows = ref<Row[]>(Array.from({ length: 80 }, (_, index) => ({
  id: index + 1,
  name: `员工 ${index + 1}`,
  department: departments[index % departments.length]!,
  role: roles[index % roles.length]!,
  score: 60 + (index * 7) % 41,
  status: index % 3 === 0 ? '在职' : index % 3 === 1 ? '休假' : '出差'
})))

const columns: DataTableColumns<Row> = [
  { title: '姓名', key: 'name', width: 140 },
  { title: '部门', key: 'department', width: 140 },
  { title: '职位', key: 'role', width: 140 },
  { title: '评分', key: 'score', width: 100, align: 'right' },
  { title: '状态', key: 'status', width: 100, align: 'center' }
]

const crossHover = ref(true)
</script>

<template>
  <section class="cross-hover-demo">
    <div class="intro">
      <h2>十字高亮</h2>
      <p>开启后，鼠标所在单元格的整列会和当前行一起高亮，交叉位置使用更深的颜色。</p>
      <p>请关闭斑马纹功能</p>
      <label class="switch">
        <input v-model="crossHover" type="checkbox">
        <span>启用 cross 高亮</span>
      </label>
    </div>

    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :cross-hover="crossHover"
      :max-height="420"
      :bordered="true"
      :single-line="false"
      :theme-overrides="{
        light: {
          tdColorHover: '#e6f7ff', // 行 hover 颜色
          // tdColorHoverCross: 'red', // 交叉位置颜色
        },
      }"
    />
  </section>
</template>

<style scoped>
.cross-hover-demo {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.intro {
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fff;
}

h2 {
  margin: 0 0 6px;
  font-size: 18px;
}

p {
  margin: 0 0 12px;
  color: #667085;
}

.switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
</style>
