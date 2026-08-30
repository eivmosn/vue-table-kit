import type { CSSProperties, Ref, VNode, VNodeChild } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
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
  TableBaseColumn,
  TmNode
} from '../../interface'
import type { TableSpanLayout } from '../../layouts/span-layout'
import type { groupConditionalStyles } from '../../utils/index'
import type {
  VirtualListInst
} from '../../virtualization'
import type {
  VirtualColumnLayout,
  VirtualColumnWindow
} from '../../virtualization/core/column-window'
import type { renderBodyCells } from './body-render-cell'
import type {
  renderBodyRowShell,
  renderExpandedBodyRow
} from './body-render-row'
import { pxfy } from 'seemly'
import {
  getViewportStartIndex
} from '../../virtualization'
import { resolveBodyRowStyle } from './body-row-style'

/** 行渲染工厂上下文。使用结构化对象传递依赖，不创建行组件。 */
export interface BodyRowRenderContext {
  mergedClsPrefix: string
  colCount: number
  bodyWidthPx: string | undefined
  rowCount: number
  renderExpand: RenderExpand | undefined
  stickyExpandedRows: boolean
  rowProps: CreateRowProps | undefined
  rowClassName: string | CreateRowClassName | undefined
  conditionalStyles: ReturnType<typeof groupConditionalStyles>
  spanLayout: TableSpanLayout
  cols: ColItem[]
  heightForRow: DataTableHeightForRow | undefined
  minRowHeight: number
  mergedExpandedRowKeySet: Set<RowKey>
  hasCellEvents: boolean
  getCellEventProps: ReturnType<typeof useTableEvents>['getCellEventProps']
  editable: boolean
  isEditingCell: DataTableEditInjection['isEditingCell']
  // options API 渲染上下文中 ref 已被解包，此处为当前编辑模式字符串
  editModeRef: 'cell' | 'row'
  startCellEdit: DataTableEditInjection['startCellEdit']
  startRowEdit: DataTableEditInjection['startRowEdit']
  cancelEdit: () => void
  hasChildren: boolean
  childTriggerColIndex: number
  indentStyle: CSSProperties | undefined
  loadingKeySet: Set<RowKey>
  handleUpdateExpanded: ReturnType<typeof useBodyExpand>['handleUpdateExpanded']
  registerFocusEl: DataTableEditInjection['registerFocusEl']
  currentPage: number
  handleCheckboxUpdateChecked: ReturnType<typeof useBodySelection>['handleCheckboxUpdateChecked']
  handleRadioUpdateChecked: ReturnType<typeof useBodySelection>['handleRadioUpdateChecked']
  renderIndexCell: ReturnType<typeof useRowDrag>['renderIndexCell']
  rowDragEnabled: boolean
  visibleRowNumberMap: Map<RowKey, number>
  // options API 渲染上下文中 ref 已被解包，此处为 showLine 列标识集合
  showLineKeysSetRef: ReadonlySet<ColumnKey>
  getColumnLeft: VirtualColumnLayout<ColItem>['getColumnLeft']
  fixedColumnLeftMap: Record<ColumnKey, { start: number, end: number } | undefined>
  fixedColumnRightMap: Record<ColumnKey, { start: number, end: number } | undefined>
  getRowEventProps: ReturnType<typeof useTableEvents>['getRowEventProps']
  getRowDragProps: ReturnType<typeof useRowDrag>['getRowDragProps']
  hasRowEvents: boolean
  renderBodyCells: typeof renderBodyCells
  renderBodyRowShell: typeof renderBodyRowShell
  renderExpandedBodyRow: typeof renderExpandedBodyRow
  resolveWindow: VirtualColumnLayout<ColItem>['resolveWindow']
  leftFixedColsCount: number
  rightFixedColsCount: number
  virtualListRef: VirtualListInst | null
  hoverKey: RowKey | null
  displayedData: RowRenderInfo[]
  renderExpandIcon: RenderExpandIcon | undefined
  renderCell: (
    | undefined
    | ((value: any, rowData: object, column: TableBaseColumn) => VNodeChild)
  )
  dataTableSlots: DataTableSlots
}

/**
 * 创建正文行纯渲染函数。
 *
 * @param context - 行级样式、列布局和单元格渲染依赖
 * @returns 可供普通表格和虚拟列表复用的行渲染函数
 */
export function createBodyRowRenderer(context: BodyRowRenderContext) {
  let renderWindowStart = -1
  let renderWindowEnd = -1
  let renderWindow: VirtualColumnWindow<ColItem> | undefined
  const {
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

    displayedData
  } = context

  /** 横向虚拟窗口缓存：窗口参数未变化时复用上次计算结果。 */
  function cacheRenderWindow(
    startColIndex: number,
    endColIndex: number
  ): VirtualColumnWindow<ColItem> {
    const window = resolveWindow(startColIndex, endColIndex)
    renderWindow = window
    renderWindowStart = startColIndex
    renderWindowEnd = endColIndex
    return window
  }

  return ({
    // Normal
    rowInfo,
    displayedRowIndex,
    isVirtual,
    // Virtual X
    isVirtualX,
    startColIndex,
    endColIndex
  }: {
    rowInfo: RowRenderInfo
    displayedRowIndex: number
    isVirtual: boolean
    // for horizontal virtual list
    isVirtualX: boolean
    startColIndex: number
    endColIndex: number
  }): VNode => {
    const { index: actualRowIndex } = rowInfo
    if ('isExpandedRow' in rowInfo) {
      return renderExpandedBodyRow(rowInfo, displayedRowIndex, {
        clsPrefix: mergedClsPrefix,
        colCount,
        bodyWidthPx,
        rowCount,
        renderExpand: renderExpand!,
        stickyExpandedRows
      })
    }
    const isSummary = 'isSummaryRow' in rowInfo
    const { tmNode, key: rowKey } = rowInfo
    const { rawNode: rowData } = tmNode
    const expanded = mergedExpandedRowKeySet.has(rowKey)
    const props
      = !isSummary && rowProps
        ? rowProps(rowData, actualRowIndex)
        : undefined
    const rowStyle = resolveBodyRowStyle({
      rowData,
      rowIndex: actualRowIndex,
      rowInfo,
      rowClassName,
      conditionalStyles,
      tmNode: tmNode as TmNode
    })
    const mergedRowClassName = rowStyle.className
    const conditionalRowStyle = rowStyle.conditionalStyle
    const striped = rowStyle.striped
    const centerColumnStart = leftFixedColsCount
    const centerColumnEnd = colCount - rightFixedColsCount
    let renderedCenterStart = centerColumnStart
    let renderedCenterEnd = centerColumnEnd
    let iteratedCols: readonly ColItem[] = cols
    if (isVirtualX) {
      const columnWindow
        = renderWindow !== undefined
          && renderWindowStart === startColIndex
          && renderWindowEnd === endColIndex
          ? renderWindow
          : cacheRenderWindow(startColIndex, endColIndex)
      const windowColumns = columnWindow.columns
      const windowCenterStart = Math.max(
        centerColumnStart,
        columnWindow.startIndex
      )
      const windowCenterEnd = Math.min(
        centerColumnEnd,
        columnWindow.endIndex + 1
      )
      renderedCenterStart = Math.min(
        windowCenterStart,
        windowCenterEnd
      )
      renderedCenterEnd = Math.max(
        renderedCenterStart,
        windowCenterEnd
      )
      const additionalOwnerIndexes
        = spanLayout.getAdditionalOwnerColumnIndexes(
          displayedRowIndex,
          startColIndex,
          endColIndex
        )
      if (additionalOwnerIndexes.length) {
        const columnByIndex = new Map<number, ColItem>(
          windowColumns.map((column: ColItem) => [column.index, column])
        )
        additionalOwnerIndexes.forEach((columnIndex: number) => {
          columnByIndex.set(columnIndex, cols[columnIndex])
          renderedCenterStart = Math.min(
            renderedCenterStart,
            columnIndex
          )
        })
        iteratedCols = [...columnByIndex.values()].sort(
          (left: ColItem, right: ColItem) => left.index - right.index
        )
      }
      else {
        iteratedCols = windowColumns
      }
      iteratedCols.forEach((column) => {
        if (column.fixed)
          return
        const state = spanLayout.getCell(
          displayedRowIndex,
          column.index
        )
        renderedCenterEnd = Math.max(
          renderedCenterEnd,
          state?.range.colEnd ?? column.index + 1
        )
      })
    }
    const virtualXRowHeight = isVirtualX
      ? pxfy(heightForRow?.(rowData, actualRowIndex) || minRowHeight)
      : undefined
    const virtualStartRowIndex = isVirtual
      ? getViewportStartIndex(context.virtualListRef)
      : 0
    const cells = renderBodyCells({
      iteratedCols,
      spanLayout,
      displayedRowIndex,
      isVirtual,
      isVirtualX,
      virtualStartRowIndex,
      colCount,
      rowCount,
      displayedData,
      mergedClsPrefix,
      mergedExpandedRowKeySet,
      conditionalStyles,
      conditionalRowStyle,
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
      renderExpandIcon: context.renderExpandIcon,
      renderCell: context.renderCell,
      dataTableSlots: context.dataTableSlots,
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
      virtualXRowHeight,
      heightForRow,
      centerColumnStart,
      centerColumnEnd,
      renderedCenterStart,
      renderedCenterEnd,
      leftFixedColsCount,
      rightFixedColsCount,
      rowInfo,
      hoverKey: context.hoverKey
    })
    const rowEventProps
      = isSummary || !hasRowEvents
        ? undefined
        : getRowEventProps({
            rowData,
            rowIndex: actualRowIndex,
            rowKey
          })
    const dragProps
      = isSummary || !rowDragEnabled
        ? undefined
        : getRowDragProps(rowData, rowKey, tmNode as TmNode)
    return renderBodyRowShell({
      clsPrefix: mergedClsPrefix,
      rowInfo,
      displayedRowIndex,
      rowCount,
      cells,
      expanded,
      rowClassName: mergedRowClassName,
      conditionalRowStyle,
      rowProps: props,
      rowEventProps,
      dragProps,
      virtualXRowHeight,
      striped
    })
  }
}
