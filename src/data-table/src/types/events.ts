import type { ColumnKey, InternalRowData, RowData, RowKey } from './basic'
import type { TableColumn } from './column'

export interface DataTableRowEventParams<T = InternalRowData> {
  event: MouseEvent
  rowData: T
  rowIndex: number
  rowKey: RowKey
}

export interface DataTableCellEventParams<
  T = InternalRowData
> extends DataTableRowEventParams<T> {
  column: TableColumn<T>
  columnIndex: number
  columnKey: ColumnKey
}

export type DataTableRowEventHandler<T = InternalRowData> = (
  params: DataTableRowEventParams<T>
) => void

export type DataTableCellEventHandler<T = InternalRowData> = (
  params: DataTableCellEventParams<T>
) => void

// 右键菜单参数里提供的标准行操作方法（内部自动更新表格数据）
export interface DataTableRowActions {
  moveUp: () => void
  moveDown: () => void
  moveToTop: () => void
  moveToBottom: () => void
  insertAbove: (newRow?: RowData) => void
  insertBelow: (newRow?: RowData) => void
}

// 统一右键菜单事件参数，通过 type 区分触发区域
// 公共字段（column/rowData/actions/getValue 等）均为可选，未提供时为 undefined，
// 用户可用可选链直接访问；需要更精确类型时可收窄 type 或使用细分类型。
export interface DataTableContextmenuParams<T = InternalRowData> {
  event: MouseEvent
  type: 'header' | 'cell' | 'summary'
  // 列信息（header/cell/summary 均提供）
  column?: TableColumn<T>
  columnKey?: ColumnKey
  columnIndex?: number
  // 行信息（仅 cell）
  rowData?: T
  rowKey?: RowKey
  rowIndex?: number
  // 标准行操作（仅 cell）
  actions?: DataTableRowActions
  // 取值（cell 为原始值，summary 为提取数字后的值，header 无）
  getValue?: () => any
}

// 细分类型：需要精确类型时使用
export interface DataTableHeaderContextmenuParams<T = InternalRowData> {
  event: MouseEvent
  type: 'header'
  column: TableColumn<T>
  columnKey: ColumnKey
  columnIndex: number
}

export interface DataTableCellContextmenuParams<T = InternalRowData> {
  event: MouseEvent
  type: 'cell'
  rowData: T
  rowKey: RowKey
  rowIndex: number
  column: TableColumn<T>
  columnKey: ColumnKey
  columnIndex: number
  actions: DataTableRowActions
  getValue: () => any
}

export interface DataTableSummaryContextmenuParams<T = InternalRowData> {
  event: MouseEvent
  type: 'summary'
  column: TableColumn<T>
  columnKey: ColumnKey
  columnIndex: number
  getValue: () => any
}

export type DataTableContextmenuEventHandler<T = InternalRowData> = (
  params: DataTableContextmenuParams<T>
) => void

export type OnUpdateExpandedRowKeys = (keys: RowKey[]) => void
export type OnUpdateCheckedRowKeys = (
  keys: RowKey[],
  rows: InternalRowData[],
  meta: {
    row: InternalRowData | undefined
    action: 'check' | 'uncheck' | 'checkAll' | 'uncheckAll'
  }
) => void
