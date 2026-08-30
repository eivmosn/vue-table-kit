import type { Ref } from 'vue'
import type { ColItem } from '../../composables/use-group-header'
import type { ColumnKey, TableBaseColumn, TableColumn } from '../../interface'
import type { ColumnResizePreview } from './ResizeButton'
import {
  clampValueFollowCSSRules,
  DEFAULT_RESIZABLE_COLUMN_MIN_WIDTH
} from '../../utils/index'

/** 列宽拖拽控制器所需的依赖。 */
export interface ColumnResizeControllerContext {
  colsRef: Ref<ColItem[]>
  cellElsRef: Ref<Record<ColumnKey, HTMLTableCellElement>>
  mergedClsPrefixRef: Ref<string>
  onUnstableColumnResize: (
    resizedWidth: number,
    limitedWidth: number,
    column: TableBaseColumn,
    getColumnWidth: (key: ColumnKey) => number | undefined
  ) => void
  doUpdateResizableWidth: (
    column: TableColumn,
    width: number,
    fixed?: 'left' | 'right' | false
  ) => void
}

interface ColumnResizeStartState {
  actualTableWidth: number
  otherColumnsLayoutWidth: number
  startActualWidth: number
  startLayoutWidth: number
  /**
   * 当前列从起始位置开始所能使用的最大视觉宽度。
   *
   * 列宽拖拽不能把列的右边界推到表格边界之外；该值在拖拽开始时
   * 由表格右边界与当前单元格左边界的距离确定。
   */
  maxActualWidth: number
}

/** 创建表头列宽拖拽控制器，逻辑与原组件内实现一一对应。 */
export function createColumnResizeController(
  context: ColumnResizeControllerContext
) {
  const {
    colsRef,
    cellElsRef,
    mergedClsPrefixRef,
    onUnstableColumnResize,
    doUpdateResizableWidth
  } = context
  const resizeStartStateMap = new Map<ColumnKey, ColumnResizeStartState>()

  function getCellActualWidth(key: ColumnKey): number | undefined {
    const element = cellElsRef.value[key]
    return element?.getBoundingClientRect().width
  }

  /**
   * 将指示线对应的视觉宽度反算为 colgroup 中需要保存的布局宽度。
   *
   * 当列宽总和小于表格容器时，`min-width: 100%` 会让浏览器按比例
   * 拉伸所有列，不能直接把视觉宽度作为 `<col>` 宽度保存。
   */
  function resolveResizeWidths(
    state: ColumnResizeStartState,
    desiredActualWidth: number,
    column: TableBaseColumn
  ): { actualWidth: number, layoutWidth: number } {
    const { actualTableWidth, otherColumnsLayoutWidth } = state
    const minWidth
      = column.minWidth ?? DEFAULT_RESIZABLE_COLUMN_MIN_WIDTH
    const limitedByColumn = clampValueFollowCSSRules(
      desiredActualWidth,
      minWidth,
      column.maxWidth
    )
    // 除列自身的 min/max 外，表格右边界也是拖拽时的硬上限。不要使用
    // 布局宽度剩余值作为上限，因为表格可能通过 min-width: 100% 被拉伸，
    // 否则会在列尚未到达右边界时提前截断拖拽范围。
    const tableBoundedWidth = Number.isFinite(state.maxActualWidth)
      ? Math.max(0, state.maxActualWidth)
      : Number.POSITIVE_INFINITY
    const limitedActualWidth = Math.max(
      0,
      Math.min(limitedByColumn, tableBoundedWidth)
    )
    let layoutWidth: number

    if (
      limitedActualWidth >= actualTableWidth
      || limitedActualWidth + otherColumnsLayoutWidth >= actualTableWidth
    ) {
      layoutWidth = limitedActualWidth
    }
    else {
      layoutWidth
        = limitedActualWidth * otherColumnsLayoutWidth
          / Math.max(1, actualTableWidth - limitedActualWidth)
    }

    const layoutTableWidth = otherColumnsLayoutWidth + layoutWidth
    const actualWidth
      = layoutTableWidth < actualTableWidth && layoutTableWidth > 0
        ? actualTableWidth * layoutWidth / layoutTableWidth
        : layoutWidth
    return { actualWidth, layoutWidth }
  }

  /**
   * 计算当前拖拽位移对应的受限列宽。
   *
   * @param column - 当前调整宽度的列
   * @param displacementX - 相对拖拽起点的横向位移
   * @returns 受最小和最大列宽约束后的预览信息
   */
  function getColumnResizePreview(
    column: TableBaseColumn,
    displacementX: number
  ): ColumnResizePreview | undefined {
    const state = resizeStartStateMap.get(column.key)
    if (!state)
      return undefined

    const { actualWidth, layoutWidth } = resolveResizeWidths(
      state,
      state.startActualWidth + displacementX,
      column
    )
    return {
      displacementX: actualWidth - state.startActualWidth,
      width: actualWidth,
      layoutWidth
    }
  }

  /**
   * 记录拖拽开始宽度并创建初始预览。
   *
   * @param column - 当前调整宽度的列
   * @returns 当前列的初始宽度预览
   */
  function handleColumnResizeStart(
    column: TableBaseColumn
  ): ColumnResizePreview | undefined {
    const element = cellElsRef.value[column.key]
    const startActualWidth = element?.getBoundingClientRect().width
    const tableElement = element?.closest('table')
    const actualTableWidth = tableElement?.getBoundingClientRect().width
    const startLayoutWidth = colsRef.value.find(
      col => col.key === column.key
    )?.width
    const tableRect = tableElement?.getBoundingClientRect()
    const scrollContainer = tableElement?.closest(
      `.${mergedClsPrefixRef.value}-data-table-base-table-header, .${mergedClsPrefixRef.value}-data-table-base-table-body`
    )
    const scrollContainerRect = scrollContainer?.getBoundingClientRect()
    const cellRect = element?.getBoundingClientRect()
    if (
      startActualWidth === undefined
      || actualTableWidth === undefined
      || startLayoutWidth === undefined
      || tableRect === undefined
      || cellRect === undefined
    ) {
      return undefined
    }
    const totalLayoutWidth = colsRef.value.reduce(
      (total, col) => total + col.width,
      0
    )
    resizeStartStateMap.set(column.key, {
      actualTableWidth,
      otherColumnsLayoutWidth: totalLayoutWidth - startLayoutWidth,
      startActualWidth,
      startLayoutWidth,
      // clientWidth 不包含滚动条宽度，使用它得到小屏/横向滚动时
      // 真正可视的表格右边界，而不是内部滚动内容的宽度。
      maxActualWidth: scrollContainerRect
        ? Math.max(
            0,
            scrollContainerRect.left
            + (scrollContainer?.clientWidth ?? 0)
            - cellRect.left
          )
        : Math.max(0, tableRect.right - cellRect.left)
    })
    return {
      displacementX: 0,
      width: startActualWidth,
      layoutWidth: startLayoutWidth
    }
  }

  /**
   * 计算拖拽中的列宽预览，不修改实际列宽。
   *
   * @param column - 当前调整宽度的列
   * @param displacementX - 相对拖拽起点的横向位移
   * @returns 当前受限后的列宽预览
   */
  function handleColumnResizePreview(
    column: TableBaseColumn,
    displacementX: number
  ): ColumnResizePreview | undefined {
    return getColumnResizePreview(column, displacementX)
  }

  /**
   * 在鼠标松开时提交最终列宽。
   *
   * @param column - 当前调整宽度的列
   * @param displacementX - 相对拖拽起点的最终横向位移
   */
  function handleColumnResizeEnd(
    column: TableBaseColumn,
    displacementX: number,
    fixed: 'left' | 'right' | false
  ): void {
    const state = resizeStartStateMap.get(column.key)
    const preview = getColumnResizePreview(column, displacementX)
    if (!state || !preview)
      return

    const widthAfterResize = state.startActualWidth + displacementX
    onUnstableColumnResize(
      widthAfterResize,
      preview.width,
      column,
      getCellActualWidth
    )
    doUpdateResizableWidth(column, preview.layoutWidth, fixed)
    resizeStartStateMap.delete(column.key)
  }

  return {
    getCellActualWidth,
    handleColumnResizeStart,
    handleColumnResizePreview,
    handleColumnResizeEnd
  }
}
