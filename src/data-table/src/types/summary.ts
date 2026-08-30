import type { CSSProperties, VNodeChild } from 'vue'
import type { InternalRowData } from './basic'

export type CreateSummary<T = InternalRowData> = (
  tableData: T[],
  context: SummaryContext<T>
) => DataTableSummaryRow[]

export interface SummaryContext<T = InternalRowData> {
  flattenedData: T[]
}

export interface SummaryCell {
  value?: VNodeChild
  colSpan?: number
  rowSpan?: number
  style?: CSSProperties
  className?: string
}
export type SummaryRowData = Record<string, SummaryCell>

export type DataTableSummaryPosition
  = 'top' | 'bottom' | 'fixed-top' | 'fixed-bottom'

export interface DataTableSummaryRow {
  key?: string | number
  position?: DataTableSummaryPosition
  cells: SummaryRowData
  // 整行默认样式（优先级低于 cell. style）
  style?: CSSProperties
  // 整行默认类名
  className?: string
}

export interface SummaryRows {
  top: DataTableSummaryRow[]
  bottom: DataTableSummaryRow[]
  fixedTop: DataTableSummaryRow[]
  fixedBottom: DataTableSummaryRow[]
}
