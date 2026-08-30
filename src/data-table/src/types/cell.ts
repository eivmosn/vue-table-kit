import type { VNodeChild } from 'vue'
import type { InternalRowData } from './basic'
import type { TableBaseColumn } from './column'

export interface DataTableCellTypeContext<T = InternalRowData> {
  value: unknown
  rowData: T
  rowIndex: number
  column: TableBaseColumn<T>
  columnIndex: number
}

export type DataTableTagType
  = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'

export interface DataTableTagItem {
  key?: string | number
  label: VNodeChild
  type?: DataTableTagType
  bordered?: boolean
}

export interface DataTableTagOptions<T = InternalRowData> {
  label?: VNodeChild | ((context: DataTableCellTypeContext<T>) => VNodeChild)
  type?: DataTableTagType | ((context: DataTableCellTypeContext<T>) => DataTableTagType)
  bordered?: boolean
  items?: DataTableTagItem[] | ((context: DataTableCellTypeContext<T>) => DataTableTagItem[])
}

export type DataTableCellType = 'tag'
export type DataTableCellTypeOptions<T = InternalRowData>
  = DataTableTagOptions<T>
    | ((context: DataTableCellTypeContext<T>) => DataTableTagOptions<T>)
