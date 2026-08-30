import type { HTMLAttributes } from 'vue'
import type { TreeNode } from '../../../tree/src'

export type ColumnKey = string | number
export type RowKey = string | number

export type RowData = Record<string, any>

export type InternalRowData = Record<string, unknown>

export type CreateRowKey<T = InternalRowData> = (row: T) => RowKey
export type CreateRowClassName<T = InternalRowData> = (
  row: T,
  index: number
) => string
export type CreateRowProps<T = InternalRowData> = (
  row: T,
  index: number
) => HTMLAttributes
export type CreateCellProps<T = InternalRowData> = (
  row: T,
  index: number
) => HTMLAttributes

export type DataTableHeightForRow<T = RowData> = (
  rowData: T,
  rowIndex: number
) => number

export type TmNode = TreeNode<InternalRowData>
