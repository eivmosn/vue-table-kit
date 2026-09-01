<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  dept: string
  team: string
  name: string
  role: string
  level: string
  years: number
}

// 部门 -> 小组 -> 成员，用于演示纵向合并单元格
const members: Row[] = [
  { id: 1, dept: '研发部', team: '前端组', name: '赵一', role: '前端工程师', level: 'P6', years: 4 },
  { id: 2, dept: '研发部', team: '前端组', name: '钱二', role: '前端工程师', level: 'P5', years: 2 },
  { id: 3, dept: '研发部', team: '后端组', name: '孙三', role: '后端工程师', level: 'P7', years: 6 },
  { id: 4, dept: '产品部', team: '平台组', name: '李四', role: '产品经理', level: 'P6', years: 5 },
  { id: 5, dept: '产品部', team: '平台组', name: '周五', role: '产品经理', level: 'P5', years: 3 },
  { id: 6, dept: '产品部', team: '增长组', name: '吴六', role: '产品运营', level: 'P5', years: 2 },
  { id: 7, dept: '设计部', team: '视觉组', name: '郑七', role: '视觉设计师', level: 'P6', years: 4 },
  { id: 8, dept: '设计部', team: '交互组', name: '王八', role: '交互设计师', level: 'P6', years: 5 },
  { id: 9, dept: '市场部', team: '品牌组', name: '冯九', role: '品牌策划', level: 'P5', years: 3 },
  { id: 10, dept: '市场部', team: '渠道组', name: '陈十', role: '渠道经理', level: 'P7', years: 8 },
  { id: 11, dept: '市场部', team: '渠道组', name: '褚十一', role: '渠道专员', level: 'P4', years: 1 },
  { id: 12, dept: '市场部', team: '品牌组', name: '卫十二', role: '文案策划', level: 'P4', years: 1 },
]

const rows = ref<Row[]>(members)

/** 计算每个分组首行开始合并的行数，非首行返回 0（不合并，被上方覆盖） */
function createRowSpan(key: 'dept' | 'team') {
  const starts = new Map<string, number>()
  const counts = new Map<string, number>()
  rows.value.forEach((row) => {
    const group = row[key]
    if (!starts.has(group))
      starts.set(group, starts.size)
    counts.set(group, (counts.get(group) ?? 0) + 1)
  })
  // 按首次出现顺序展开每个分组的「组首行索引」
  const firstIndexByGroup = new Map<string, number>()
  rows.value.forEach((row, index) => {
    if (!firstIndexByGroup.has(row[key]))
      firstIndexByGroup.set(row[key], index)
  })
  return (rowData: Row, rowIndex: number) => {
    const group = rowData[key]
    const first = firstIndexByGroup.get(group)!
    return rowIndex === first ? (counts.get(group) ?? 1) : 0
  }
}

const columns: DataTableColumns<Row> = [
  {
    title: '部门',
    key: 'dept',
    width: 120,
    align: 'center',
    rowSpan: createRowSpan('dept'),
  },
  {
    title: '小组',
    key: 'team',
    width: 120,
    align: 'center',
    rowSpan: createRowSpan('team'),
  },
  { title: '姓名', key: 'name', width: 120 },
  { title: '岗位', key: 'role', width: 140 },
  { title: '职级', key: 'level', width: 80, align: 'center' },
  { title: '司龄(年)', key: 'years', width: 100, align: 'right' },
]
</script>

<template>
  <div>
    <p class="hint">
      部门与小组两列按分组纵向合并单元格
    </p>
    <DataTable
      v-model:data="rows"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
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
