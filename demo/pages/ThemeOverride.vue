<script setup lang="ts">
import type { DataTableColumns } from '../../src/index'
import { h, ref } from 'vue'
import { DataTable } from '../../src/index'

interface Row {
  id: number
  name: string
  dept: string
  title: string
  salary: number
  status: '在职' | '试用' | '离职'
  joinedAt: string
  remark: string
}

const names = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨帆', '赵磊', '黄敏', '周杰', '吴倩', '郑爽', '冯磊']
const depts = ['研发部', '产品部', '设计部', '市场部']

const ALL_ROWS: Row[] = Array.from({ length: 14 }, (_, index) => ({
  id: index + 1,
  name: names[index % names.length]!,
  dept: depts[index % depts.length]!,
  title: index % 4 === 0 ? '组长' : '组员',
  salary: 8000 + index * 900,
  status: index % 6 === 5 ? '试用' : index % 8 === 7 ? '离职' : '在职',
  joinedAt: `202${(index % 5) + 1}-0${(index % 9) + 1}-1${index % 9}`,
  remark: index % 3 === 0 ? '重点培养' : '—',
}))

const rows = ref<Row[]>([...ALL_ROWS])
const dark = ref(false)
const loading = ref(false)
const checkedRowKeys = ref<number[]>([1])

// 主表格列：覆盖到所有 UI 形态
const columns: DataTableColumns<Row> = [
  { type: 'selection', width: 44, fixed: 'left' }, // Checkbox 子主题
  {
    type: 'expand',
    width: 44,
    fixed: 'left',
    // 展开内容，体现 expandTriggerSize 与单元格样式
    renderExpand: row => h('div', { style: 'padding: 4px 8px; color: #999;' }, `${row.name} 的展开详情：${row.dept} · ${row.title} · 月薪 ${row.salary}`),
  },
  {
    type: 'index',
    title: '#',
    width: 56,
    fixed: 'left',
    draggable: true, // 行拖拽：体验把手圆点、胶囊颜色、拖拽中透明度
    draggableText: row => `移动 ${row.name}`,
  },
  { title: '姓名', key: 'name', width: 110, fixed: 'left', resizable: true }, // 固定列 + 阴影
  { title: '部门', key: 'dept', width: 110, resizable: true }, // 列宽拖拽
  { title: '岗位', key: 'title', width: 90, align: 'center', resizable: true },
  { title: '月薪', key: 'salary', width: 120, align: 'right', resizable: true },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '入职时间', key: 'joinedAt', width: 120, resizable: true },
  { title: '备注', key: 'remark', width: 140, fixed: 'right' }, // 右侧固定列阴影
]

function toggleLoading(): void {
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 1500)
}
</script>

<template>
  <div class="theme-demo">
    <div class="toolbar">
      <button class="toolbar__btn" @click="dark = !dark">
        切换为{{ dark ? '亮色' : '暗色' }}主题
      </button>
      <button class="toolbar__btn" @click="toggleLoading">
        展示加载态
      </button>
      <button class="toolbar__btn" @click="rows = []">
        展示空态
      </button>
      <button class="toolbar__btn toolbar__btn--plain" @click="rows = [...ALL_ROWS]">
        恢复数据
      </button>
      <span class="status">{{ dark ? 'dark' : 'light' }} 模式 · 橙色系品牌覆盖</span>
    </div>
    <p class="hint">
      下方所有样式均由 <code>theme-overrides</code> 覆盖（变量含义见源码注释）：
    </p>
    <div class="table-wrap" :style="{ background: dark ? '#18181c' : '#fff' }">
      <DataTable
        v-model:data="rows"
        v-model:checked-row-keys="checkedRowKeys"
        :columns="columns"
        :row-key="(row: Row) => row.id"
        :dark="dark"
        :loading="loading"
        :bordered="true"
        :max-height="420"
        :single-line="false"
        striped
        sticky-expanded-rows
      />
    </div>
  </div>
</template>

<style scoped>
.theme-demo {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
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

.hint {
  margin: 0 0 10px;
  color: #888;
  font-size: 13px;
}

.hint code {
  padding: 1px 6px;
  border-radius: 3px;
  background: #f0f0f0;
  color: #c7254e;
}

.table-wrap {
  min-height: 0;
  padding: 10px;
  border-radius: 6px;
  margin-bottom: 12px;
}

.table-wrap--small {
  flex-shrink: 0;
}
</style>
