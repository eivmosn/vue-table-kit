import type { CSSProperties } from 'vue'
import type { ColumnKey, InternalRowData } from './basic'
import type { TableColumn } from './column'

// 条件样式：条件命中的上下文（供 match 回调判断）
export interface ConditionalStyleContext<T = InternalRowData> {
  scope: 'row' | 'cell' | 'summary'
  // 当前行数据（row/cell 有）
  rowData?: T
  rowIndex?: number
  // 当前列完整配置（cell/summary 有），供复杂逻辑使用
  column?: TableColumn<T>
  // 当前列标识（cell/summary 有）
  columnKey?: ColumnKey
  // 当前值：cell 为单元格原始值，summary 为提取数字后的值
  value?: any
  // 树形层级（根为 0）；非树形数据恒为 0
  level?: number
  // 是否为叶子节点；非树形数据恒为 true
  isLeaf?: boolean
}

// 条件样式规则（针对 row/cell/summary 的逻辑变色）
export interface ConditionalStyleRule<T = InternalRowData> {
  // 作用范围
  scope: 'row' | 'cell' | 'summary'
  // 命中条件
  match: (context: ConditionalStyleContext<T>) => boolean
  // 命中后应用的样式（style 与 className 至少提供其一）
  style?: CSSProperties
  className?: string
  // scope 为 cell/summary 时，限定作用于某列；缺省作用于所有列
  columnKey?: ColumnKey
}
