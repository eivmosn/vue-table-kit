import type { Ref, VNodeChild } from 'vue'
import type { ScrollbarProps } from '../../../_internal/scrollbar/src/Scrollbar'
import type { MergedTheme } from '../../../_mixins'
import type { TreeMate } from '../../../tree/src'
import type { DataTableTheme } from '../../styles'
import type { ColItem, RowItem } from '../composables/use-group-header'
import type { VirtualColumnLayout } from '../virtualization/core/column-window'
import type {
  ColumnKey,
  CreateRowClassName,
  CreateRowProps,
  DataTableHeightForRow,
  InternalRowData,
  RowData,
  RowKey,
  TmNode
} from './basic'
import type {
  Expandable,
  RenderExpand,
  RenderExpandIcon,
  TableBaseColumn,
  TableColumn,
  TableColumns
} from './column'
import type { DataTableEditState } from './edit'
import type { DataTableOnLoad } from './inst'
import type { DataTableSetupProps } from './props'
import type { DataTableSlots } from './slots'
import type { SummaryRows } from './summary'
import { createInjectionKey } from '../../../_utils'

/** 主题与插槽：类名前缀、主题、props/slots 及通用渲染回调。 */
export interface DataTableThemeInjection {
  props: DataTableSetupProps
  slots: DataTableSlots
  componentId: string
  mergedClsPrefixRef: Ref<string>
  mergedThemeRef: Ref<MergedTheme<DataTableTheme>>
  renderCell: Ref<
    | undefined
    | ((value: any, rowData: object, column: TableBaseColumn) => VNodeChild)
  >
}

/** 布局与列：列/行结构、尺寸、虚拟滚动开关、固定列与 showLine。 */
export interface DataTableLayoutInjection {
  colsRef: Ref<ColItem[]>
  rowsRef: Ref<RowItem[][]>
  virtualColumnLayoutRef: Ref<VirtualColumnLayout<ColItem>>
  scrollXRef: Ref<string | number | undefined>
  mergedTableLayoutRef: Ref<'auto' | 'fixed'>
  bodyWidthRef: Ref<number | null>
  maxHeightRef: Ref<string | number | undefined>
  minHeightRef: Ref<string | number | undefined>
  flexHeightRef: Ref<boolean>
  xScrollableRef: Ref<boolean>
  explicitlyScrollableRef: Ref<boolean>
  showHeaderRef: Ref<boolean>
  virtualScrollRef: Ref<boolean>
  virtualScrollXRef: Ref<boolean>
  virtualScrollHeaderRef: Ref<boolean>
  headerHeightRef: Ref<number>
  minRowHeightRef: Ref<number>
  heightForRowRef: Ref<DataTableHeightForRow | undefined>
  scrollbarPropsRef: Ref<ScrollbarProps | undefined>
  indentRef: Ref<number>
  childTriggerColIndexRef: Ref<number>
  stripedRef: Ref<boolean>
  rowPropsRef: Ref<CreateRowProps | undefined>
  rowClassNameRef: Ref<string | CreateRowClassName | undefined>
  fixedColumnLeftMapRef: Ref<
    Record<ColumnKey, { start: number, end: number } | undefined>
  >
  fixedColumnRightMapRef: Ref<
    Record<ColumnKey, { start: number, end: number } | undefined>
  >
  leftFixedColumnsRef: Ref<TableColumns>
  rightFixedColumnsRef: Ref<TableColumns>
  leftActiveFixedColKeyRef: Ref<ColumnKey | null>
  leftActiveFixedChildrenColKeysRef: Ref<ColumnKey[]>
  rightActiveFixedColKeyRef: Ref<ColumnKey | null>
  rightActiveFixedChildrenColKeysRef: Ref<ColumnKey[]>
  showLineKeysSetRef: Ref<ReadonlySet<ColumnKey>>
}

/** 数据与树：分页数据、树节点、展开/懒加载状态与数据更新方法。 */
export interface DataTableDataInjection {
  paginatedDataRef: Ref<TmNode[]>
  rawPaginatedDataRef: Ref<InternalRowData[]>
  treeMateRef: Ref<TreeMate<InternalRowData, InternalRowData, InternalRowData>>
  mergedCurrentPageRef: Ref<number>
  hoverKeyRef: Ref<RowKey | null>
  expandableRef: Ref<Expandable | undefined>
  mergedExpandedRowKeysRef: Ref<RowKey[]>
  renderExpandRef: Ref<undefined | RenderExpand>
  renderExpandIconRef: Ref<undefined | RenderExpandIcon>
  loadingKeySetRef: Ref<Set<RowKey>>
  onLoadRef: Ref<DataTableOnLoad | undefined>
  loadingRef: Ref<boolean>
  stickyExpandedRowsRef: Ref<boolean>
  summaryRowsRef: Ref<SummaryRows>
  doUpdateData: (data: RowData[]) => void
  doUpdateExpandedRowKeys: (keys: RowKey[]) => void
}

/** 勾选：全选/半选状态与勾选操作方法。 */
export interface DataTableCheckInjection {
  mergedCheckedRowKeySetRef: Ref<Set<RowKey>>
  mergedInderminateRowKeySetRef: Ref<Set<RowKey>>
  someRowsCheckedRef: Ref<boolean>
  allRowsCheckedRef: Ref<boolean>
  headerCheckboxDisabledRef: Ref<boolean>
  doCheckAll: (checkWholeTable?: boolean) => void
  doUncheckAll: (checkWholeTable?: boolean) => void
  doCheck: (
    rowKey: RowKey | RowKey[],
    single: boolean,
    rowInfo: RowData
  ) => void
  doUncheck: (rowKey: RowKey | RowKey[], rowInfo: RowData) => void
}

/** 编辑：编辑态状态与进出编辑的操作方法。 */
export interface DataTableEditInjection {
  editingRef: Ref<DataTableEditState | null>
  editModeRef: Ref<'cell' | 'row'>
  isEditingCell: (rowKey: RowKey, colKey?: ColumnKey) => boolean
  isRowEditing: (rowKey: RowKey) => boolean
  startCellEdit: (rowKey: RowKey, colKey: ColumnKey) => void
  startRowEdit: (rowKey: RowKey, colKey: ColumnKey) => void
  cancelEdit: () => void
  registerFocusEl: (colKey: ColumnKey, el: HTMLElement | null) => void
}

/** 滚动与列宽：表头/表身滚动同步、列宽拖拽提交。 */
export interface DataTableScrollInjection {
  handleTableHeaderScroll: (e: Event) => void
  handleTableBodyScroll: (e: Event) => void
  syncScrollState: (deltaX?: number, deltaY?: number) => void
  setHeaderScrollLeft: (scrollLeft: number) => void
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
}

/** 全部区域注入的合并视图，便于整体理解各域职责。 */
export type DataTableInjection
  = DataTableThemeInjection
    & DataTableLayoutInjection
    & DataTableDataInjection
    & DataTableCheckInjection
    & DataTableEditInjection
    & DataTableScrollInjection

export const dataTableThemeKey
  = createInjectionKey<DataTableThemeInjection>('data-table-theme')
export const dataTableLayoutKey
  = createInjectionKey<DataTableLayoutInjection>('data-table-layout')
export const dataTableDataKey
  = createInjectionKey<DataTableDataInjection>('data-table-data')
export const dataTableCheckKey
  = createInjectionKey<DataTableCheckInjection>('data-table-check')
export const dataTableEditKey
  = createInjectionKey<DataTableEditInjection>('data-table-edit')
export const dataTableScrollKey
  = createInjectionKey<DataTableScrollInjection>('data-table-scroll')
