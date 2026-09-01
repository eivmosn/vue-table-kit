<script setup lang="ts">
import type { DataTableColumns, DataTableInst } from '../../src/index'
import { computed, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  department: string
  role: string
  status: '在职' | '休假' | '离职'
  score: number
  email: string
  location: string
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏']
const departments = ['研发部', '产品部', '设计部', '市场部']
const roles = ['工程师', '经理', '专员', '设计师']
const statuses: Row['status'][] = ['在职', '在职', '休假', '离职']

// 超过 100 行后会自动启用虚拟滚动，scrollTo({ index/key }) 也能直接定位到未渲染的行。
const rows = ref<Row[]>(
  Array.from({ length: 120 }, (_, index) => ({
    id: index + 1,
    name: names[index % names.length]!,
    department: departments[index % departments.length]!,
    role: roles[index % roles.length]!,
    status: statuses[index % statuses.length]!,
    score: 60 + ((index * 17) % 41),
    email: `user${index + 1}@example.com`,
    location: ['北京', '上海', '广州', '深圳'][index % 4]!,
  })),
)

const tableRef = ref<DataTableInst | null>(null)
const lastAction = ref('尚未调用 scrollTo')

const columns: DataTableColumns<Row> = [
  { type: 'index', title: '#', width: 60 },
  { title: '姓名', key: 'name', width: 120 },
  { title: '部门', key: 'department', width: 120 },
  { title: '职位', key: 'role', width: 120 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '评分', key: 'score', width: 100, align: 'right' },
  { title: '邮箱', key: 'email', width: 220 },
  { title: '办公地点', key: 'location', width: 140 },
]

function run(label: string, action: () => void): void {
  action()
  lastAction.value = label
}

function scrollTop(): void {
  run('滚动到顶部', () => tableRef.value?.scrollTo({ position: 'top', behavior: 'smooth' }))
}

function scrollBottom(): void {
  run('滚动到底部（平滑）', () => tableRef.value?.scrollTo({ position: 'bottom', behavior: 'smooth' }))
}

function scrollToIndex(): void {
  run('滚动到第 51 行', () => tableRef.value?.scrollTo({ index: 50, behavior: 'smooth' }))
}

function scrollToKey(): void {
  run('滚动到 key 为 101 的行', () => tableRef.value?.scrollTo({ key: 101, behavior: 'smooth' }))
}

function scrollToPosition(): void {
  run('滚动到横向 260px、纵向 300px', () => tableRef.value?.scrollTo({ left: 260, top: 300, behavior: 'smooth' }))
}

const actionHint = computed(() => `最近一次操作：${lastAction.value}`)
</script>

<template>
  <div class="scroll-to-demo">
    <p class="hint">
      通过表格实例调用 <code>scrollTo</code>，支持坐标、顶部/底部、行索引和行 key 定位。
      本例共 {{ rows.length }} 行，已自动启用虚拟滚动。
    </p>

    <div class="toolbar">
      <button class="toolbar__btn" @click="scrollTop">
        滚动到顶部
      </button>
      <button class="toolbar__btn" @click="scrollBottom">
        滚动到底部
      </button>
      <button class="toolbar__btn" @click="scrollToIndex">
        定位第 51 行
      </button>
      <button class="toolbar__btn" @click="scrollToKey">
        定位 key=101
      </button>
      <button class="toolbar__btn toolbar__btn--plain" @click="scrollToPosition">
        定位 left=260, top=300
      </button>
      <span class="status">{{ actionHint }}</span>
    </div>

    <div class="api-card">
      <div><code>tableRef.value?.scrollTo({ position: 'top' })</code><span>回到顶部</span></div>
      <div><code>tableRef.value?.scrollTo({ position: 'bottom' })</code><span>滚动到底部</span></div>
      <div><code>tableRef.value?.scrollTo({ index: 50 })</code><span>定位到第 51 行（从 0 开始）</span></div>
      <div><code>tableRef.value?.scrollTo({ key: 101 })</code><span>按 row-key 定位</span></div>
      <div><code>tableRef.value?.scrollTo({ left: 260, top: 300 })</code><span>定位到指定横纵坐标</span></div>
    </div>

    <DataTable
      ref="tableRef"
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
.scroll-to-demo {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.hint {
  margin: 0;
  color: #666;
  font-size: 13px;
}

.hint code,
.api-card code {
  padding: 1px 4px;
  border-radius: 3px;
  background: #f5f5f5;
  color: #1677ff;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.toolbar__btn {
  padding: 5px 11px;
  border: 1px solid #1677ff;
  border-radius: 4px;
  background: #1677ff;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}

.toolbar__btn:hover {
  background: #4096ff;
}

.toolbar__btn--plain {
  background: #fff;
  color: #1677ff;
}

.toolbar__btn--plain:hover {
  background: #e6f4ff;
}

.status {
  color: #888;
  font-size: 12px;
}

.api-card {
  display: grid;
  gap: 5px;
  padding: 9px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fafafa;
  color: #666;
  font-size: 12px;
}

.api-card div {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
