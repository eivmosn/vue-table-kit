<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { h, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  title: string
  phone: string
  email: string
  years: number
  skills: string[]
  intro: string
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏', '周杰', '吴倩']
const depts = ['研发部', '产品部', '设计部', '市场部']
const titles = ['工程师', '经理', '专员', '设计师']
const skillsPool = ['Vue', 'TypeScript', 'Node.js', '可视化', '性能优化', '工程化']

const rows = ref<Row[]>(
  Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    name: names[index]!,
    dept: depts[index % depts.length]!,
    title: titles[index % titles.length]!,
    phone: `138-0000-${String(index + 1).padStart(4, '0')}`,
    email: `user${index + 1}@example.com`,
    years: (index % 7) + 1,
    skills: skillsPool.filter((_, skillIndex) => (index + skillIndex) % 3 !== 0),
    intro: `负责${depts[index % depts.length]}相关业务的日常开发与协作，入职 ${(index % 7) + 1} 年。`,
  })),
)

// 默认展开两条（司龄 >= 3 满足 expandable 条件）
const expandedRowKeys = ref<number[]>([3, 4])

const columns: DataTableColumns<Row> = [
  {
    type: 'expand',
    width: 12,
    // 仅司龄 >= 3 年的行允许展开
    expandable: row => row.years >= 3,
    renderExpand: row => h('div', { class: 'expand-detail' }, [
      h('div', { class: 'expand-detail__intro' }, row.intro),
      h('div', { class: 'expand-detail__grid' }, [
        h('span', `部门：${row.dept}`),
        h('span', `岗位：${row.title}`),
        h('span', `电话：${row.phone}`),
        h('span', `邮箱：${row.email}`),
        h('span', `司龄：${row.years} 年`),
        h('span', `技能：${row.skills.join(' / ')}`),
      ]),
    ]),
  },
  { title: '姓名', key: 'name', width: 110 },
  { title: '部门', key: 'dept', width: 110 },
  { title: '岗位', key: 'title', width: 110 },
  { title: '司龄(年)', key: 'years', width: 100, align: 'right' },
]
</script>

<template>
  <div>
    <p class="hint">
      点击行首箭头展开详情（司龄 ≥ 3 年才可展开），已展开 {{ expandedRowKeys.length }} 行：
      <strong>{{ expandedRowKeys.join('、') || '无' }}</strong>
    </p>
    <DataTable
      v-model:data="rows"
      v-model:expanded-row-keys="expandedRowKeys"
      :columns="columns"
      :row-key="(row: Row) => row.id"
      :bordered="true"
      :max-height="800"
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

.expand-detail {
  padding: 8px 4px;
}

.expand-detail__intro {
  margin: 0 0 8px;
  color: #555;
  font-size: 13px;
}

.expand-detail__grid {
  display: grid;
  grid-template-columns: repeat(3, auto);
  gap: 6px 24px;
  font-size: 12px;
  color: #888;
}
</style>
