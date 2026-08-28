import type {
  CSSProperties,
  ExtractPropTypes,
  HTMLAttributes,
  PropType,
  Ref,
  VNode,
  VNodeChild
} from 'vue'
import type {
  ScrollTo as InternalScrollbarScrollTo,
  ScrollbarProps
} from '../../_internal/scrollbar/src/Scrollbar'
import type { MergedTheme } from '../../_mixins'
import type { ExtractPublicPropTypes, MaybeArray } from '../../_utils'
import type { EllipsisProps } from '../../ellipsis/src/Ellipsis'
import type { TreeMate, TreeNode } from '../../tree/src'
import type { DataTableTheme, DataTableThemeVars } from '../styles'
import type { ColItem, RowItem } from './composables/use-group-header'
import type { DataTableSpinProps } from './public-types'
import type {
  VirtualListInst,
  VirtualListScrollTo
} from './virtualization'
import type { VirtualColumnLayout } from './virtualization/core/column-window'
import { createInjectionKey } from '../../_utils'

export const dataTableProps = {
  autoScroll: {
    type: [Boolean, Object] as PropType<boolean | DataTableAutoScrollOptions>,
    default: false
  },
  themeOverrides: Object as PropType<DataTableThemeOverrides>,
  dark: Boolean,
  onUnstableColumnResize: Function as PropType<
    (
      resizedWidth: number,
      limitedWidth: number,
      column: TableBaseColumn,
      getColumnWidth: (key: ColumnKey) => number | undefined
    ) => void
  >,
  minHeight: [Number, String] as PropType<string | number>,
  maxHeight: [Number, String] as PropType<string | number>,
  // Use any type as row data to make prop data acceptable
  columns: {
    type: Array as PropType<TableColumns<any>>,
    default: () => []
  },
  // 指定这些列（按 key）把右侧边框延伸到数据区底部，且这些列禁止调整列宽
  showLine: {
    type: Array as PropType<ColumnKey[]>,
    default: () => []
  },
  rowClassName: [String, Function] as PropType<
    string | CreateRowClassName<any>
  >,
  rowProps: Function as PropType<CreateRowProps<any>>,
  // 条件样式规则：针对行/单元格/汇总的逻辑变色
  conditionalStyles: {
    type: Array as PropType<ConditionalStyleRule<any>[]>,
    default: () => []
  },
  onRowClick: [Function, Array] as PropType<
    MaybeArray<DataTableRowEventHandler<any>>
  >,
  onRowDblclick: [Function, Array] as PropType<
    MaybeArray<DataTableRowEventHandler<any>>
  >,
  // 统一右键菜单事件，覆盖表头(header)/单元格(cell)/表尾(summary)，通过 type 区分
  onContextmenu: [Function, Array] as PropType<
    MaybeArray<DataTableContextmenuEventHandler<any>>
  >,
  onCellClick: [Function, Array] as PropType<
    MaybeArray<DataTableCellEventHandler<any>>
  >,
  onCellDblclick: [Function, Array] as PropType<
    MaybeArray<DataTableCellEventHandler<any>>
  >,
  rowKey: Function as PropType<CreateRowKey<any>>,
  summary: [Function] as PropType<CreateSummary<any>>,
  data: {
    type: Array as PropType<RowData[]>,
    default: () => []
  },
  'onUpdate:data': [Function, Array] as PropType<
    MaybeArray<(data: RowData[]) => void>
  >,
  onUpdateData: [Function, Array] as PropType<
    MaybeArray<(data: RowData[]) => void>
  >,
  loading: Boolean,
  bordered: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined
  },
  bottomBordered: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined
  },
  striped: Boolean,
  defaultCheckedRowKeys: {
    type: Array as PropType<RowKey[]>,
    default: () => []
  },
  checkedRowKeys: Array as PropType<RowKey[]>,
  singleLine: {
    type: Boolean,
    default: true
  },
  showHeader: {
    type: Boolean,
    default: true
  },
  singleColumn: Boolean,
  remote: Boolean,
  defaultExpandedRowKeys: {
    type: Array as PropType<RowKey[]>,
    default: []
  },
  defaultExpandAll: Boolean,
  expandedRowKeys: Array as PropType<RowKey[]>,
  stickyExpandedRows: Boolean,
  virtualScroll: {
    type: [Boolean, String] as PropType<boolean | 'auto'>,
    default: 'auto'
  },
  virtualScrollX: {
    type: [Boolean, String] as PropType<boolean | 'auto'>,
    default: 'auto'
  },
  virtualScrollHeader: Boolean,
  headerHeight: { type: Number, default: 28 },
  heightForRow: Function as PropType<DataTableHeightForRow>,
  minRowHeight: { type: Number, default: 28 },
  tableLayout: {
    type: String as PropType<'auto' | 'fixed'>,
    default: 'auto'
  },
  allowCheckingNotLoaded: Boolean,
  cascade: {
    type: Boolean,
    default: true
  },
  childrenKey: {
    type: String,
    default: 'children'
  },
  indent: {
    type: Number,
    default: 16
  },
  flexHeight: Boolean,
  scrollbarProps: Object as PropType<ScrollbarProps>,
  renderCell: Function as PropType<
    (value: any, rowData: object, column: TableBaseColumn) => VNodeChild
  >,
  renderExpandIcon: Function as PropType<RenderExpandIcon>,
  spinProps: Object as PropType<DataTableSpinProps>,
  onLoad: Function as PropType<DataTableOnLoad>,
  // 纵向滚动到底部（进入底部的那一刻）触发；已到底后横向滚动不会重复触发
  onScrollBottom: Function as PropType<() => void>,
  'onUpdate:checkedRowKeys': [Function, Array] as PropType<
    MaybeArray<OnUpdateCheckedRowKeys>
  >,
  onUpdateCheckedRowKeys: [Function, Array] as PropType<
    MaybeArray<OnUpdateCheckedRowKeys>
  >,
  'onUpdate:expandedRowKeys': [Function, Array] as PropType<
    MaybeArray<OnUpdateExpandedRowKeys>
  >,
  onUpdateExpandedRowKeys: [Function, Array] as PropType<
    MaybeArray<OnUpdateExpandedRowKeys>
  >,
  editable: Boolean,
  editMode: {
    type: String as PropType<'cell' | 'row'>,
    default: 'cell'
  },
  onScroll: Function as PropType<(e: Event) => void>
} as const

/** 自动纵向滚动配置。speed 为滚动间隔（毫秒），scrollTop 为每次滚动像素。 */
export interface DataTableAutoScrollOptions {
  speed?: number
  scrollTop?: number
  loop?: boolean
  hoverable?: boolean
}

export interface DataTableCellSlotProps<T = InternalRowData> {
  rowData: T
  rowIndex: number
  column: TableBaseColumn<T>
  columnIndex: number
  // 当前单元格是否处于编辑态
  isEditing: boolean
  // 绑定到编辑态根元素上的 callback ref，进入编辑时组件会自动尝试调用其 focus
  editFocusRef: (el: any) => void
}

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

export type DataTableSlots<T = InternalRowData> = {
  default?: () => VNode[]
  empty?: () => VNode[]
  loading?: () => VNode[]
} & {
  // 按列 key 命名的单元格具名插槽，例如 <template #owner="{ rowData }">
  [key: string]: ((props: DataTableCellSlotProps<T>) => VNodeChild) | undefined
}

// 编辑态：同一时刻最多编辑一个单元格(cell)或一行(row)
export interface DataTableEditState {
  kind: 'cell' | 'row'
  rowKey: RowKey
  // 进入编辑时用户点击的列（聚焦目标）；cell 模式即编辑列，row 模式仍记录点击列
  colKey?: ColumnKey
}

export interface DataTableThemeOverrides {
  light?: Partial<DataTableThemeVars>
  dark?: Partial<DataTableThemeVars>
}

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

export type TmNode = TreeNode<InternalRowData>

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

export type DataTableHeightForRow<T = RowData> = (
  rowData: T,
  rowIndex: number
) => number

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

export interface DataTableInjection {
  props: DataTableSetupProps
  slots: DataTableSlots
  indentRef: Ref<number>
  childTriggerColIndexRef: Ref<number>
  componentId: string
  hoverKeyRef: Ref<RowKey | null>
  mergedClsPrefixRef: Ref<string>
  mergedThemeRef: Ref<MergedTheme<DataTableTheme>>
  scrollXRef: Ref<string | number | undefined>
  rowsRef: Ref<RowItem[][]>
  colsRef: Ref<ColItem[]>
  virtualColumnLayoutRef: Ref<VirtualColumnLayout<ColItem>>
  paginatedDataRef: Ref<TmNode[]>
  leftFixedColumnsRef: Ref<TableColumns>
  rightFixedColumnsRef: Ref<TableColumns>
  leftActiveFixedColKeyRef: Ref<ColumnKey | null>
  leftActiveFixedChildrenColKeysRef: Ref<ColumnKey[]>
  rightActiveFixedColKeyRef: Ref<ColumnKey | null>
  rightActiveFixedChildrenColKeysRef: Ref<ColumnKey[]>
  fixedColumnLeftMapRef: Ref<
    Record<ColumnKey, { start: number, end: number } | undefined>
  >
  fixedColumnRightMapRef: Ref<
    Record<ColumnKey, { start: number, end: number } | undefined>
  >
  mergedCurrentPageRef: Ref<number>
  someRowsCheckedRef: Ref<boolean>
  allRowsCheckedRef: Ref<boolean>
  loadingRef: Ref<boolean>
  rowClassNameRef: Ref<string | CreateRowClassName | undefined>
  mergedCheckedRowKeySetRef: Ref<Set<RowKey>>
  mergedInderminateRowKeySetRef: Ref<Set<RowKey>>
  mergedExpandedRowKeysRef: Ref<RowKey[]>
  rowKeyRef: Ref<CreateRowKey | undefined>
  renderExpandRef: Ref<undefined | RenderExpand>
  summaryRowsRef: Ref<SummaryRows>
  rawPaginatedDataRef: Ref<InternalRowData[]>
  virtualScrollRef: Ref<boolean>
  virtualScrollXRef: Ref<boolean>
  minRowHeightRef: Ref<number>
  heightForRowRef: Ref<DataTableHeightForRow | undefined>
  virtualScrollHeaderRef: Ref<boolean>
  headerHeightRef: Ref<number>
  bodyWidthRef: Ref<number | null>
  mergedTableLayoutRef: Ref<'auto' | 'fixed'>
  maxHeightRef: Ref<string | number | undefined>
  minHeightRef: Ref<string | number | undefined>
  xScrollableRef: Ref<boolean>
  explicitlyScrollableRef: Ref<boolean>
  rowPropsRef: Ref<CreateRowProps | undefined>
  flexHeightRef: Ref<boolean>
  headerCheckboxDisabledRef: Ref<boolean>
  stripedRef: Ref<boolean>
  showHeaderRef: Ref<boolean>
  onLoadRef: Ref<DataTableOnLoad | undefined>
  loadingKeySetRef: Ref<Set<RowKey>>
  expandableRef: Ref<Expandable<any> | undefined>
  stickyExpandedRowsRef: Ref<boolean>
  renderExpandIconRef: Ref<undefined | RenderExpandIcon>
  treeMateRef: Ref<TreeMate<InternalRowData, InternalRowData, InternalRowData>>
  scrollbarPropsRef: Ref<ScrollbarProps | undefined>
  doUpdateData: (data: RowData[]) => void
  doUpdateExpandedRowKeys: (keys: RowKey[]) => void
  onUnstableColumnResize: (
    resizedWidth: number,
    limitedWidth: number,
    column: TableBaseColumn,
    getColumnWidth: (key: ColumnKey) => number | undefined
  ) => void
  getResizableWidth: (key: ColumnKey) => number | undefined
  clearResizableWidth: () => void
  doUpdateResizableWidth: (
    column: TableColumn,
    width: number,
    fixed?: 'left' | 'right' | false
  ) => void
  doUncheckAll: (checkWholeTable?: boolean) => void
  doCheckAll: (checkWholeTable?: boolean) => void
  doCheck: (
    rowKey: RowKey | RowKey[],
    single: boolean,
    rowInfo: RowData
  ) => void
  doUncheck: (rowKey: RowKey | RowKey[], rowInfo: RowData) => void
  handleTableHeaderScroll: (e: Event) => void
  handleTableBodyScroll: (e: Event) => void
  syncScrollState: (deltaX?: number, deltaY?: number) => void
  setHeaderScrollLeft: (scrollLeft: number) => void
  renderCell: Ref<
    | undefined
    | ((value: any, rowData: object, column: TableBaseColumn) => VNodeChild)
  >
  editingRef: Ref<DataTableEditState | null>
  editModeRef: Ref<'cell' | 'row'>
  isEditingCell: (rowKey: RowKey, colKey?: ColumnKey) => boolean
  isRowEditing: (rowKey: RowKey) => boolean
  startCellEdit: (rowKey: RowKey, colKey: ColumnKey) => void
  startRowEdit: (rowKey: RowKey, colKey: ColumnKey) => void
  cancelEdit: () => void
  registerFocusEl: (colKey: ColumnKey, el: HTMLElement | null) => void
  showLineKeysSetRef: Ref<ReadonlySet<ColumnKey>>
}

export const dataTableInjectionKey
  = createInjectionKey<DataTableInjection>('table-kit-data-table')

export interface MainTableInjection {
  leftActiveFixedColKey: ColumnKey | null
  rightActiveFixedColKey: ColumnKey | null
}

export type OnUpdateExpandedRowKeys = (keys: RowKey[]) => void
export type OnUpdateCheckedRowKeys = (
  keys: RowKey[],
  rows: InternalRowData[],
  meta: {
    row: InternalRowData | undefined
    action: 'check' | 'uncheck' | 'checkAll' | 'uncheckAll'
  }
) => void

export type DataTableScrollTo = InternalScrollbarScrollTo & VirtualListScrollTo

export interface MainTableRef {
  getHeaderElement: () => HTMLElement | null
  getBodyElement: () => HTMLElement | null
  getSummaryElements: () => HTMLElement[]
  syncRowHeight: (rowKey: RowKey) => void
  scrollTo: DataTableScrollTo
}

export interface MainTableBodyRef {
  getScrollContainer: () => HTMLElement | null
  syncRowHeight: (rowKey: RowKey) => void
  scrollTo: DataTableScrollTo
}

export interface MainTableHeaderRef {
  $el: HTMLElement | null
  virtualListRef: Ref<VirtualListInst | null>
}

export interface MainTableSummaryRef {
  getScrollContainer: () => HTMLElement | null
}

export interface DataTableInst {
  scrollTo: DataTableScrollTo
  syncRowHeight: (rowKey: RowKey) => void
  getCurrentPageData: () => InternalRowData[]
}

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

export type DataTableOnLoad = (node: RowData) => Promise<void>

export type DataTableProps = ExtractPublicPropTypes<typeof dataTableProps>
export type DataTableSetupProps = ExtractPropTypes<typeof dataTableProps>
