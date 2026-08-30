import type { CSSProperties, HTMLAttributes, VNodeChild } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
import type { useBodyExpand } from '../../composables/use-body-expand'
import type { useBodySelection } from '../../composables/use-body-selection'
import type { ColItem } from '../../composables/use-group-header'
import type { useRowDrag } from '../../composables/use-row-drag'
import type { useTableEvents } from '../../composables/use-table-events'
import type {
  ColumnKey,
  DataTableEditInjection,
  DataTableHeightForRow,
  DataTableSlots,
  RenderExpandIcon,
  RowKey,
  SummaryRowData,
  TableBaseColumn,
  TmNode
} from '../../interface'
import type { TableSpanLayout } from '../../layouts/span-layout'
import type { groupConditionalStyles } from '../../utils/index'
import type { VirtualColumnLayout } from '../../virtualization/core/column-window'
import { pxfy, repeat } from 'seemly'
import { h, mergeProps } from 'vue'
import { createTreeRowPath, getColumnValue, getSummaryCell, isShowLineColumn, resolveConditionalStyle } from '../../utils/index'
import RenderSafeCheckbox from '../BodyCheckbox'
import RenderSafeRadio from '../BodyRadio'
import ExpandTrigger from '../ExpandTrigger'
import { renderDataTableCell } from '../TableCell'
import { renderBodyCellContent } from './body-render-cell-content'
import { renderVirtualColumnSpacer } from './virtual-column-spacer'

const EMPTY_CELL_PROPS: HTMLAttributes = {}

/** 单元格渲染上下文。字段保持为只读输入，避免热路径产生组件实例。 */
export interface BodyCellRenderContext {
  iteratedCols: readonly ColItem[]
  isVirtualX: boolean
  conditionalRowStyle: { style?: CSSProperties }
  spanLayout: TableSpanLayout
  displayedRowIndex: number
  isVirtual: boolean
  virtualStartRowIndex: number
  colCount: number
  rowCount: number
  displayedData: RowRenderInfo[]
  mergedClsPrefix: string
  mergedExpandedRowKeySet: Set<RowKey>
  conditionalStyles: ReturnType<typeof groupConditionalStyles>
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
  getColumnLeft: VirtualColumnLayout<ColItem>['getColumnLeft']
  fixedColumnLeftMap: Record<ColumnKey, { start: number, end: number } | undefined>
  fixedColumnRightMap: Record<ColumnKey, { start: number, end: number } | undefined>
  virtualXRowHeight: string | undefined
  heightForRow: DataTableHeightForRow | undefined
  centerColumnStart: number
  centerColumnEnd: number
  renderedCenterStart: number
  renderedCenterEnd: number
  leftFixedColsCount: number
  rightFixedColsCount: number
  rowInfo: RowRenderInfo
  hoverKey: RowKey | null
  renderExpandIcon: RenderExpandIcon | undefined
  renderCell: (
    | undefined
    | ((value: any, rowData: object, column: TableBaseColumn) => VNodeChild)
  )
  dataTableSlots: DataTableSlots
  // options API 渲染上下文中 ref 已被解包，此处为 showLine 列标识集合
  showLineKeysSetRef: ReadonlySet<ColumnKey>
}

/**
 * 渲染当前行的所有可见单元格。
 *
 * @param context - 当前行和列窗口渲染上下文
 * @returns 单元格及横向虚拟列 spacer 的 VNode 列表
 */
export function renderBodyCells(context: BodyCellRenderContext): VNodeChild[] {
  const {
    iteratedCols,
    isVirtualX,
    spanLayout,
    displayedRowIndex,
    isVirtual,
    virtualStartRowIndex,
    colCount,
    rowCount,
    displayedData,
    mergedClsPrefix,
    mergedExpandedRowKeySet,
    conditionalStyles,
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
    conditionalRowStyle
  } = context
  const { key: rowKey } = rowInfo
  const cells = iteratedCols.map((col) => {
    const colIndex = col.index
    const spanState = spanLayout.getCell(
      displayedRowIndex,
      colIndex
    )
    const spanRange = spanState?.range
    const isViewportOwner
      = spanState?.kind === 'row-continuation'
        && isVirtual
        && displayedRowIndex === virtualStartRowIndex
    if (
      spanState?.kind === 'covered'
      || (spanState?.kind === 'row-continuation' && !isViewportOwner)
    ) {
      return null
    }
    const { column } = col
    const colKey = col.key
    const mergedColSpan = spanRange?.colSpan ?? 1
    const mergedRowSpan = spanRange?.rowSpan ?? 1
    const renderedRowSpan
      = isViewportOwner && spanRange !== undefined
        ? spanRange.rowEnd - displayedRowIndex
        : mergedRowSpan
    const isLastCol = spanRange
      ? spanRange.colEnd === colCount
      : colIndex + 1 === colCount
    const isLastRow = spanRange
      ? spanRange.rowEnd === rowCount
      : displayedRowIndex + 1 === rowCount
    const isCrossRowTd = mergedRowSpan > 1
    let isSpanHovered = false
    if (
      isCrossRowTd
      && context.hoverKey !== null
      && spanRange !== undefined
    ) {
      for (
        let rowIndex = spanRange.ownerRowIndex;
        rowIndex < spanRange.rowEnd;
        rowIndex++
      ) {
        if (displayedData[rowIndex]?.key === context.hoverKey) {
          isSpanHovered = true
          break
        }
      }
    }
    const spanOwnerRow
      = spanRange === undefined
        ? undefined
        : displayedData[spanRange.ownerRowIndex]
    const spanBackgroundColor
      = isVirtual && spanRange !== undefined && !isSpanHovered
        ? spanOwnerRow && 'isSummaryRow' in spanOwnerRow
          ? 'var(--i-merged-th-color)'
          : spanOwnerRow
            && 'striped' in spanOwnerRow
            && spanOwnerRow.striped
            ? 'var(--i-merged-td-color-striped)'
            : 'var(--i-merged-td-color)'
        : undefined
    const cellRowInfo
      = isViewportOwner && spanRange !== undefined
        ? displayedData[spanRange.ownerRowIndex]
        : rowInfo
    if (!cellRowInfo || 'isExpandedRow' in cellRowInfo)
      return null
    const cellIsSummary = 'isSummaryRow' in cellRowInfo
    const cellRowData = cellRowInfo.tmNode.rawNode
    const cellActualRowIndex = cellRowInfo.index
    const cellRowKey = cellRowInfo.key
    const cellTmNode = cellRowInfo.tmNode
    const cellExpanded = mergedExpandedRowKeySet.has(cellRowKey)
    const { cellProps } = column
    const summaryCell = cellIsSummary
      ? getSummaryCell(cellRowData as SummaryRowData, column)
      : undefined
    const resolvedCellProps = cellProps?.(
      cellRowData,
      cellActualRowIndex
    )
    // 单元格条件样式
    const conditionalCellStyle = !cellIsSummary
      ? resolveConditionalStyle(
          conditionalStyles.cell,
          {
            scope: 'cell',
            rowData: cellRowData,
            rowIndex: cellActualRowIndex,
            column,
            columnKey: colKey,
            // 响应式 getter：数据变化时实时取最新值
            get value() {
              return getColumnValue(cellRowData, colKey)
            },
            level: (cellTmNode as TmNode).level,
            isLeaf: (cellTmNode as TmNode).isLeaf
          }
        )
      : {}
    const cellEventProps
      = cellIsSummary || !hasCellEvents
        ? undefined
        : getCellEventProps({
            column,
            columnIndex: colIndex,
            columnKey: colKey,
            rowData: cellRowData,
            rowIndex: cellActualRowIndex,
            rowKey: cellRowKey,
            treePath: createTreeRowPath(cellTmNode as TmNode)
          })
    // 编辑态：点击普通可编辑列进入编辑，点击功能列取消编辑
    const isEditableColumn
      = column.type === undefined
        && column.editable !== false
    const editCellProps = editable
      ? {
          onClick: () => {
            if (isEditableColumn) {
              // 编辑器内部控件点击会冒泡到 td；已处于当前编辑态时
              // 不要重复创建状态，避免重建第三方编辑组件。
              if (!isEditingCell(cellRowKey, colKey)) {
                if (editModeRef === 'row')
                  startRowEdit(cellRowKey, colKey)
                else
                  startCellEdit(cellRowKey, colKey)
              }
            }
            else {
              cancelEdit()
            }
          }
        }
      : undefined
    // 三者（或条件样式）为空时复用空对象，避免每次渲染都调用 mergeProps
    // 优先级：cellProps(列配置) > cell 条件样式 > 事件/编辑态
    const mergedCellProps
      = resolvedCellProps
        || cellEventProps
        || editCellProps
        || conditionalCellStyle.className
        || conditionalCellStyle.style
        ? (mergeProps(
            conditionalCellStyle as Parameters<typeof mergeProps>[number],
            resolvedCellProps as Parameters<typeof mergeProps>[number],
            cellEventProps as Parameters<typeof mergeProps>[number],
            editCellProps as Parameters<typeof mergeProps>[number]
          ) as HTMLAttributes)
        : EMPTY_CELL_PROPS
    const isTreeCell
      = column.type === undefined
        && hasChildren
        && colIndex === childTriggerColIndex
    const treeLevel
      = isTreeCell && !cellIsSummary && 'level' in cellTmNode
        ? cellTmNode.level
        : 0
    const effectiveFixed = col.fixed
    return (
      <td
        {...mergedCellProps}
        key={colKey}
        style={[
          {
            backgroundColor: spanBackgroundColor,
            textAlign: column.align || undefined,
            width: pxfy(
              isVirtualX && spanRange
                ? getColumnLeft(spanRange.colEnd)
                - getColumnLeft(spanRange.ownerColumnIndex)
                : isVirtualX
                  ? col.width
                  : column.width
            )
          },
          isVirtualX
          && heightForRow !== undefined && {
            height: virtualXRowHeight
          },
          isVirtualX && !effectiveFixed
            ? {
                left: pxfy(getColumnLeft(colIndex)),
                top: 0,
                bottom: 0
              }
            : {
                left: pxfy(fixedColumnLeftMap[colKey]?.start),
                right: pxfy(fixedColumnRightMap[colKey]?.start)
              },
          conditionalRowStyle.style,
          summaryCell?.style,
          mergedCellProps.style || ''
        ]}
        colspan={mergedColSpan}
        rowspan={
          isVirtual
            ? spanRange === undefined
              ? undefined
              : renderedRowSpan
            : mergedRowSpan
        }
        data-col-key={colKey}
        class={[
          `${mergedClsPrefix}-data-table-td`,
          column.className,
          mergedCellProps.class,
          cellIsSummary
          && `${mergedClsPrefix}-data-table-td--summary`,
          summaryCell?.className,
          isSpanHovered
          && `${mergedClsPrefix}-data-table-td--hover`,
          effectiveFixed
          && `${mergedClsPrefix}-data-table-td--fixed-${effectiveFixed}`,
          column.align
          && `${mergedClsPrefix}-data-table-td--${column.align}-align`,
          isTreeCell && `${mergedClsPrefix}-data-table-td--tree`,
          column.type === 'selection'
          && `${mergedClsPrefix}-data-table-td--selection`,
          column.type === 'expand'
          && `${mergedClsPrefix}-data-table-td--expand`,
          column.type === 'index'
          && `${mergedClsPrefix}-data-table-td--index`,
          isLastCol && `${mergedClsPrefix}-data-table-td--last-col`,
          isLastRow && `${mergedClsPrefix}-data-table-td--last-row`,
          isLastRow
          && isShowLineColumn(column, context.showLineKeysSetRef)
          && (column.fixed === 'left'
            ? `${mergedClsPrefix}-data-table-td--show-line`
            : `${mergedClsPrefix}-data-table-td--show-line-left`)
        ]}
      >
        {renderBodyCellContent({
          column,
          cellIsSummary,
          cellRowData,
          cellRowKey,
          cellTmNode,
          cellExpanded,
          colIndex,
          mergedClsPrefix,
          treeLevel,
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
          isEditingCell,
          cellActualRowIndex,
          isTreeCell
        })}
      </td>
    )
  })

  if (isVirtualX) {
    const leftSpacer = renderVirtualColumnSpacer(
      mergedClsPrefix,
      `${String(rowKey)}__virtual_left`,
      renderedCenterStart - centerColumnStart
    )
    if (leftSpacer)
      cells.splice(leftFixedColsCount, 0, leftSpacer)
    const rightSpacer = renderVirtualColumnSpacer(
      mergedClsPrefix,
      `${String(rowKey)}__virtual_right`,
      centerColumnEnd - renderedCenterEnd
    )
    if (rightSpacer) {
      cells.splice(
        cells.length - rightFixedColsCount,
        0,
        rightSpacer
      )
    }
  }

  return cells
}
