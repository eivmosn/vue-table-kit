import type { CSSProperties, VNode, VNodeChild } from 'vue'
import type { useBodyData } from '../../composables/use-body-data'
import type { useBodyExpand } from '../../composables/use-body-expand'
import type { useBodySelection } from '../../composables/use-body-selection'
import type { ColItem } from '../../composables/use-group-header'
import type { useRowDrag } from '../../composables/use-row-drag'
import type { useTableEvents } from '../../composables/use-table-events'
import type {
  ColumnKey,
  CreateRowClassName,
  CreateRowProps,
  DataTableEditInjection,
  DataTableHeightForRow,
  DataTableSlots,
  RenderExpand,
  RenderExpandIcon,
  RowKey,
  TableBaseColumn
} from '../../interface'
import type { TableSpanLayout } from '../../layouts/span-layout'
import type { groupConditionalStyles } from '../../utils/index'
import type { VirtualListInst } from '../../virtualization'
import type { VirtualColumnLayout } from '../../virtualization/core/column-window'
import { pxfy } from 'seemly'
import { renderBodyCells } from './body-render-cell'
import {
  renderBodyRowShell,
  renderExpandedBodyRow
} from './body-render-row'
import { renderBodyTable } from './body-table'
import { renderBodyVirtualList } from './body-virtual-list'
import { createBodyRowRenderer } from './create-body-row-renderer'

/** 滚动条容器默认插槽的渲染参数。使用结构化对象传递依赖，不创建子组件。 */
export interface BodyContentOptions {
  cols: ColItem[]
  bodyData: ReturnType<typeof useBodyData>['value']
  spanLayout: TableSpanLayout
  fixedColumnLeftMap: Record<ColumnKey, { start: number, end: number } | undefined>
  fixedColumnRightMap: Record<ColumnKey, { start: number, end: number } | undefined>
  currentPage: number
  rowClassName: string | CreateRowClassName | undefined
  mergedExpandedRowKeySet: Set<RowKey>
  stickyExpandedRows: boolean
  componentId: string
  childTriggerColIndex: number
  rowProps: CreateRowProps | undefined
  handleMouseleaveTable: () => void
  handleMouseoverTable: (e: MouseEvent) => void
  renderExpand: RenderExpand | undefined
  handleCheckboxUpdateChecked: ReturnType<typeof useBodySelection>['handleCheckboxUpdateChecked']
  handleRadioUpdateChecked: ReturnType<typeof useBodySelection>['handleRadioUpdateChecked']
  handleUpdateExpanded: ReturnType<typeof useBodyExpand>['handleUpdateExpanded']
  getCellEventProps: ReturnType<typeof useTableEvents>['getCellEventProps']
  getRowDragProps: ReturnType<typeof useRowDrag>['getRowDragProps']
  getRowEventProps: ReturnType<typeof useTableEvents>['getRowEventProps']
  hasCellEvents: boolean
  hasRowEvents: boolean
  renderIndexCell: ReturnType<typeof useRowDrag>['renderIndexCell']
  heightForRow: DataTableHeightForRow | undefined
  minRowHeight: number
  virtualScrollX: boolean
  // options API 渲染上下文中 ref 已被解包，此处为当前编辑模式字符串
  editModeRef: 'cell' | 'row'
  isEditingCell: DataTableEditInjection['isEditingCell']
  startCellEdit: DataTableEditInjection['startCellEdit']
  startRowEdit: DataTableEditInjection['startRowEdit']
  cancelEdit: () => void
  registerFocusEl: DataTableEditInjection['registerFocusEl']
  // options API 渲染上下文中 ref 已被解包，此处为 showLine 列标识集合
  showLineKeysSetRef: ReadonlySet<ColumnKey>
  editable: boolean
  conditionalStyles: ReturnType<typeof groupConditionalStyles>
  indent: number
  bodyWidth: number | null
  virtualColumnLayout: VirtualColumnLayout<ColItem>
  mergedClsPrefix: string
  loadingKeySet: Set<RowKey>
  renderExpandIcon: RenderExpandIcon | undefined
  renderCell?: (
    value: any,
    rowData: object,
    column: TableBaseColumn
  ) => VNodeChild
  dataTableSlots: DataTableSlots
  mergedTableLayout: 'auto' | 'fixed'
  scrollX: string | number | undefined
  renderHeader: boolean
  empty: boolean
  xScrollable: boolean
  virtualListRef: VirtualListInst | null
  hoverKey: RowKey | null
  shouldDisplayVirtualList: boolean
  handleVirtualListResize: (e: ResizeObserverEntry) => void
  handleVirtualListScroll: (e: Event) => void
  contentStyle: CSSProperties
  createEmptyNode: () => VNode
}

/**
 * 渲染滚动条容器的默认内容（普通表格或虚拟列表）。
 *
 * 逻辑与原 TableBody 组件内的默认插槽实现一一对应。
 *
 * @param options - 插槽渲染所需的列、行与事件依赖
 * @returns 普通表格或虚拟列表 VNode
 */
export function renderBodyContent(options: BodyContentOptions): VNodeChild {
  const {
    cols,
    bodyData,
    spanLayout,
    fixedColumnLeftMap,
    fixedColumnRightMap,
    currentPage,
    rowClassName,
    mergedExpandedRowKeySet,
    stickyExpandedRows,
    componentId,
    childTriggerColIndex,
    rowProps,
    handleMouseleaveTable,
    handleMouseoverTable,
    renderExpand,
    handleCheckboxUpdateChecked,
    handleRadioUpdateChecked,
    handleUpdateExpanded,
    getCellEventProps,
    getRowDragProps,
    getRowEventProps,
    hasCellEvents,
    hasRowEvents,
    renderIndexCell,
    heightForRow,
    minRowHeight,
    virtualScrollX,
    editModeRef,
    isEditingCell,
    startCellEdit,
    startRowEdit,
    cancelEdit,
    registerFocusEl,
    showLineKeysSetRef,
    editable,
    conditionalStyles,
    indent,
    bodyWidth,
    virtualColumnLayout,
    mergedClsPrefix,
    loadingKeySet,
    renderExpandIcon,
    renderCell,
    dataTableSlots,
    mergedTableLayout,
    scrollX,
    renderHeader,
    empty,
    xScrollable,
    virtualListRef,
    hoverKey,
    shouldDisplayVirtualList,
    handleVirtualListResize,
    handleVirtualListScroll,
    contentStyle,
    createEmptyNode
  } = options
  const { length: colCount } = cols
  const {
    displayedData,
    hasChildren,
    rowDragEnabled,
    visibleRowNumberMap
  } = bodyData

  const indentStyle = hasChildren
    ? { width: pxfy(indent) }
    : undefined

  const { length: rowCount } = displayedData

  const bodyWidthValue = stickyExpandedRows ? bodyWidth : null
  const bodyWidthPx
    = bodyWidthValue === null ? undefined : `${bodyWidthValue}px`

  const {
    getColumnLeft,
    leftFixedCount: leftFixedColsCount,
    resolveWindow,
    rightFixedCount: rightFixedColsCount
  } = virtualColumnLayout

  const renderRow = createBodyRowRenderer({
    mergedClsPrefix,
    colCount,
    bodyWidthPx,
    rowCount,
    renderExpand,
    stickyExpandedRows,
    rowProps,
    rowClassName,
    conditionalStyles,
    spanLayout,
    cols,
    heightForRow,
    minRowHeight,
    mergedExpandedRowKeySet,
    hasCellEvents,
    getCellEventProps,
    editable,
    isEditingCell,
    editModeRef,
    startCellEdit,
    startRowEdit,
    cancelEdit,
    hasChildren,
    childTriggerColIndex,
    indentStyle,
    loadingKeySet,
    handleUpdateExpanded,
    registerFocusEl,
    currentPage,
    handleCheckboxUpdateChecked,
    handleRadioUpdateChecked,
    renderIndexCell,
    rowDragEnabled,
    visibleRowNumberMap,
    showLineKeysSetRef,
    getColumnLeft,
    fixedColumnLeftMap,
    fixedColumnRightMap,
    getRowEventProps,
    getRowDragProps,
    hasRowEvents,
    renderBodyCells,
    renderBodyRowShell,
    renderExpandedBodyRow,
    resolveWindow,
    leftFixedColsCount,
    rightFixedColsCount,
    virtualListRef,
    hoverKey,
    displayedData,
    renderExpandIcon,
    renderCell,
    dataTableSlots
  })

  if (!shouldDisplayVirtualList) {
    return renderBodyTable({
      clsPrefix: mergedClsPrefix,
      cols,
      componentId,
      tableLayout: mergedTableLayout,
      scrollX,
      renderHeader,
      empty,
      xScrollable,
      handleMouseleave: handleMouseleaveTable,
      handleMouseover: handleMouseoverTable,
      renderRow,
      displayedData,
      createEmptyNode
    })
  }
  else {
    return renderBodyVirtualList({
      virtualListRef: 'virtualListRef',
      displayedData,
      minRowHeight,
      clsPrefix: mergedClsPrefix,
      componentId,
      cols,
      scrollX,
      handleMouseleave: handleMouseleaveTable,
      handleMouseover: handleMouseoverTable,
      handleResize: handleVirtualListResize,
      handleScroll: handleVirtualListScroll,
      itemsStyle: contentStyle,
      itemResizable: heightForRow === undefined,
      virtualScrollX,
      renderRow
    })
  }
}
