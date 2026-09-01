import type {
  ExtractPropTypes,
  PropType,
  VNodeChild
} from 'vue'
import type { ScrollbarProps } from '../../../_internal/scrollbar/src/Scrollbar'
import type { ExtractPublicPropTypes, MaybeArray } from '../../../_utils'
import type { DataTableAutoScrollOptions } from './auto-scroll'
import type {
  ColumnKey,
  CreateRowClassName,
  CreateRowKey,
  CreateRowProps,
  DataTableHeightForRow,
  RowData,
  RowKey
} from './basic'
import type {
  RenderExpandIcon,
  TableBaseColumn,
  TableColumns
} from './column'
import type { ConditionalStyleRule } from './conditional'
import type {
  DataTableCellEventHandler,
  DataTableContextmenuEventHandler,
  DataTableRowEventHandler,
  OnUpdateCheckedRowKeys,
  OnUpdateExpandedRowKeys
} from './events'
import type { DataTableOnLoad } from './inst'
import type { DataTableSpinProps } from './spin'
import type { CreateSummary } from './summary'
import type { DataTableThemeOverrides } from './theme'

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
  /** 开启后高亮鼠标所在单元格的整列（默认关闭）。 */
  crossHover: Boolean,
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

export type DataTableProps = ExtractPublicPropTypes<typeof dataTableProps>
export type DataTableSetupProps = ExtractPropTypes<typeof dataTableProps>
