import type { CSSProperties, HTMLAttributes, VNodeChild } from 'vue'
import type { EllipsisProps } from '../../../ellipsis/src/Ellipsis'
import type { ColumnKey, InternalRowData, RowData } from './basic'
import type { DataTableCellType, DataTableCellTypeOptions } from './cell'

export type Ellipsis = boolean | EllipsisProps

export interface CommonColumnInfo<T = InternalRowData> {
  fixed?: 'left' | 'right'
  width?: number | string
  minWidth?: number | string
  maxWidth?: number | string
  className?: string
  headerCellClassName?: string
  headerCellStyle?: CSSProperties
  align?: 'left' | 'center' | 'right'
  titleAlign?: 'left' | 'center' | 'right'
  ellipsis?: Ellipsis
  cellProps?: (rowData: T, rowIndex: number) => HTMLAttributes
  // 是否可进入编辑；仅 editable 模式开启时生效。默认普通列可编辑
  editable?: boolean
  /** 内置单元格展示类型；仅影响非编辑态。 */
  cellType?: DataTableCellType
  /** 内置单元格展示类型的配置。 */
  cellTypeOptions?: DataTableCellTypeOptions<T>
}

export type TableColumnTitle
  = string | ((column: TableBaseColumn) => VNodeChild)

export type TableExpandColumnTitle
  = string | ((column: TableExpandColumn) => VNodeChild)

export type TableIndexColumnTitle
  = string | ((column: TableIndexColumn) => VNodeChild)

export type TableColumnGroupTitle
  = string | ((column: TableColumnGroup) => VNodeChild)

export type TableColumnGroup<T = InternalRowData> = {
  title?: TableColumnGroupTitle
  renderHeader?: Exclude<TableColumnGroupTitle, string>
  type?: never
  key: ColumnKey
  children: Array<TableBaseColumn<T> | TableColumnGroup<T>>

  resizable?: boolean
} & CommonColumnInfo<T>

export type TableBaseColumn<T = InternalRowData> = {
  title?: TableColumnTitle
  renderHeader?: Exclude<TableColumnTitle, string>
  titleColSpan?: number
  // for compat maybe default
  type?: never
  key: ColumnKey

  tree?: boolean

  resizable?: boolean
  minWidth?: string | number
  maxWidth?: string | number

  render?: (rowData: T, rowIndex: number) => VNodeChild
  colSpan?: (rowData: T, rowIndex: number) => number
  rowSpan?: (rowData: T, rowIndex: number) => number
} & CommonColumnInfo<T>

export type TableSelectionColumn<T = InternalRowData> = {
  type: 'selection'
  multiple?: boolean
  disabled?: (row: T) => boolean
  resizable?: boolean
  colSpan?: never
  rowSpan?: never
} & CommonColumnInfo<T>

export type TableIndexColumn<T = InternalRowData> = {
  type: 'index'
  title?: TableIndexColumnTitle
  renderHeader?: Exclude<TableIndexColumnTitle, string>
  draggable?: boolean
  /**
   * 拖拽胶囊文案。函数形式的 `rowIndex` 是视觉可见行号（从 1 起），
   * 与序号单元格显示的数字一致，而非分页数据源中的原始索引。
   */
  draggableText?: string | ((rowData: T, rowIndex: number) => string)

  resizable?: never
  colSpan?: never
  rowSpan?: never
} & CommonColumnInfo<T>

export type RenderExpand<T = InternalRowData> = (
  row: T,
  index: number
) => VNodeChild
export type RenderExpandIcon = ({
  expanded,
  rowData
}: {
  expanded: boolean
  rowData: RowData
}) => VNodeChild

// TODO: we should deprecate `index` since it would change after row is expanded
export type Expandable<T = InternalRowData> = (row: T) => boolean
export interface TableExpandColumn<T = InternalRowData> extends Omit<
  TableSelectionColumn<T>,
  'type'
> {
  type: 'expand'
  title?: TableExpandColumnTitle
  renderHeader?: Exclude<TableExpandColumnTitle, string>
  renderExpand: RenderExpand<T>
  expandable?: Expandable<T>
}

export type TableColumn<T = InternalRowData>
  = | TableColumnGroup<T>
    | TableBaseColumn<T>
    | TableSelectionColumn<T>
    | TableIndexColumn<T>
    | TableExpandColumn<T>
export type TableColumns<T = InternalRowData> = Array<TableColumn<T>>
