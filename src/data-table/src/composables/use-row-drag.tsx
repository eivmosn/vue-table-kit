import type { HTMLAttributes, Ref, VNodeChild } from 'vue'
import type { RowData, RowKey, TableIndexColumn, TmNode } from '../interface'
import type { RowDropPlacement, TreeRowPath } from '../row-drag/interface'
import type { RowDragPreviewBounds } from '../row-drag/row-drag-visual'
import { h, onBeforeUpdate, onUnmounted, shallowRef } from 'vue'
import { moveFlatRow } from '../row-drag/flat-row-sort'
import { createRowDragAutoScroll } from '../row-drag/row-drag-auto-scroll'
import { resolveRowDragText } from '../row-drag/row-drag-label'
import {
  createRowDragPreview,
  createRowDropIndicator,
  hideRowDropIndicator,
  updateRowDragPreview,
  updateRowDropIndicator
} from '../row-drag/row-drag-visual'
import { canMoveTreeRow, moveTreeRow } from '../row-drag/tree-row-sort'
import { createTreeRowPath } from '../utils'

interface UseRowDragOptions {
  clsPrefixRef: Ref<string>
  getChildrenKey: () => string
  getData: () => RowData[]
  getExpandedRowKeys: () => RowKey[]
  getIsTree: () => boolean
  getScrollContainer: () => HTMLElement | null
  onUpdateData: (data: RowData[]) => void
  onUpdateExpandedRowKeys: (keys: RowKey[]) => void
  // 拖拽开始时取消当前单元格编辑
  cancelEdit: () => void
}

interface RowDragInfo {
  rowData: RowData
  rowKey: RowKey
  treePath: TreeRowPath
}

export interface RenderIndexCellOptions {
  column: TableIndexColumn<RowData>
  draggable: boolean
  index: number
  rowIndex: number
  rowData: RowData
  rowKey: RowKey
  treeNode: TmNode
}

export interface RowDragHTMLAttributes extends HTMLAttributes {
  'data-row-drag-key'?: string
}

/**
 * 根据鼠标在目标行中的纵向位置解析投放类型。
 *
 * @param clientY - 鼠标相对视口的纵向坐标
 * @param rowRect - 当前目标行的位置尺寸
 * @param treeMode - 是否采用树形三段投放规则
 * @returns 普通表格的前后落点或树形表格的前中后落点
 */
function resolveDropPlacement(
  clientY: number,
  rowRect: DOMRect,
  treeMode: boolean
): RowDropPlacement {
  const offset = clientY - rowRect.top
  if (!treeMode)
    return offset < rowRect.height / 2 ? 'before' : 'after'
  if (offset < rowRect.height / 4)
    return 'before'
  if (offset > (rowRect.height * 3) / 4)
    return 'after'
  return 'inside'
}

/**
 * 提供普通表格和树形表格共用的鼠标行移动交互。
 *
 * @param options - 数据、树状态、滚动容器与更新回调配置
 * @returns 序号单元格渲染器和行状态属性生成器
 */
export function useRowDrag(options: UseRowDragOptions): {
  getRowDragProps: (
    rowData: RowData,
    rowKey: RowKey,
    treeNode: TmNode
  ) => RowDragHTMLAttributes
  renderIndexCell: (options: RenderIndexCellOptions) => VNodeChild
} {
  const sourceRowRef = shallowRef<RowDragInfo | null>(null)
  const rowByDomKey = new Map<string, RowDragInfo>()
  let previewElement: HTMLElement | null = null
  let indicatorElement: HTMLElement | null = null
  let dragPreviewBounds: RowDragPreviewBounds | undefined
  let dragTableElement: HTMLElement | null = null
  let targetRow: RowDragInfo | null = null
  let placement: RowDropPlacement | null = null
  let pointerClientX: number | null = null
  let pointerClientY: number | null = null

  /**
   * 在表体更新前清理旧行映射，由本次渲染的可见行重新建立索引。
   */
  function resetRowLookup(): void {
    rowByDomKey.clear()
  }

  /**
   * 将行唯一标识转换为 DOM 数据属性使用的稳定字符串。
   *
   * @param rowKey - 当前行唯一标识
   * @returns 用于查询行元素的字符串
   */
  function getDomRowKey(rowKey: RowKey): string {
    return `${typeof rowKey}:${String(rowKey)}`
  }

  /**
   * 清除当前目标行和投放提示。
   */
  function clearDropTarget(): void {
    targetRow = null
    placement = null
    hideRowDropIndicator(indicatorElement)
  }

  /**
   * 根据鼠标命中的实际行更新数据目标和投放位置。
   */
  function refreshDropTarget(): void {
    const sourceRow = sourceRowRef.value
    if (
      !sourceRow
      || pointerClientX === null
      || pointerClientY === null
      || typeof document === 'undefined'
      || typeof document.elementFromPoint !== 'function'
    ) {
      return
    }
    const element = document.elementFromPoint(pointerClientX, pointerClientY)
    const rowElement = element?.closest<HTMLElement>('tr[data-row-drag-key]')
    const domRowKey = rowElement?.dataset.rowDragKey
    const rowInfo = domRowKey ? rowByDomKey.get(domRowKey) : undefined
    if (!rowElement || !rowInfo || rowInfo.rowKey === sourceRow.rowKey) {
      clearDropTarget()
      return
    }

    const treeMode = options.getIsTree()
    if (treeMode && !canMoveTreeRow(sourceRow.treePath, rowInfo.treePath)) {
      clearDropTarget()
      return
    }
    const nextPlacement = resolveDropPlacement(
      pointerClientY,
      rowElement.getBoundingClientRect(),
      treeMode
    )
    targetRow = rowInfo
    placement = nextPlacement
    updateRowDropIndicator(
      indicatorElement,
      rowElement,
      options.getScrollContainer(),
      nextPlacement,
      options.clsPrefixRef.value
    )
  }

  const autoScroll = createRowDragAutoScroll({
    getContainer: options.getScrollContainer,
    getDragging: () => sourceRowRef.value !== null,
    getPointerClientY: () => pointerClientY,
    onScroll: refreshDropTarget
  })

  /**
   * 展开接收新子节点的目标行。
   *
   * @param targetKey - 目标行唯一标识
   */
  function expandTargetRow(targetKey: RowKey): void {
    const expandedKeys = options.getExpandedRowKeys()
    if (!expandedKeys.includes(targetKey)) {
      options.onUpdateExpandedRowKeys([...expandedKeys, targetKey])
    }
  }

  /**
   * 按当前数据落点提交普通或树形表格的新顺序。
   */
  function commitRowMove(): void {
    const sourceRow = sourceRowRef.value
    if (!sourceRow || !targetRow || !placement)
      return

    if (options.getIsTree()) {
      const nextData = moveTreeRow(
        options.getData(),
        sourceRow.treePath,
        targetRow.treePath,
        placement,
        options.getChildrenKey()
      )
      if (!nextData)
        return
      options.onUpdateData(nextData)
      if (placement === 'inside')
        expandTargetRow(targetRow.rowKey)
      return
    }

    if (placement === 'inside')
      return
    const nextData = moveFlatRow(
      options.getData(),
      sourceRow.rowData,
      targetRow.rowData,
      placement
    )
    if (nextData)
      options.onUpdateData(nextData)
  }

  /**
   * 移除全局鼠标监听并清理移动状态。
   */
  function clearMoveState(): void {
    autoScroll.stop()
    if (typeof window !== 'undefined') {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
    sourceRowRef.value = null
    clearDropTarget()
    pointerClientX = null
    pointerClientY = null
    previewElement?.remove()
    previewElement = null
    indicatorElement?.remove()
    indicatorElement = null
    dragPreviewBounds = undefined
    dragTableElement?.classList.remove(
      `${options.clsPrefixRef.value}-data-table--row-dragging`
    )
    dragTableElement = null
  }

  /**
   * 响应全局鼠标移动并同步胶囊、数据落点与自动滚动。
   *
   * @param event - 原生鼠标移动事件
   */
  function handleMouseMove(event: MouseEvent): void {
    if (!sourceRowRef.value)
      return
    event.preventDefault()
    pointerClientX = event.clientX
    pointerClientY = event.clientY
    updateRowDragPreview(
      previewElement,
      event.clientX,
      event.clientY,
      dragPreviewBounds
    )
    refreshDropTarget()
    autoScroll.start()
  }

  /**
   * 响应全局鼠标松开并提交当前行移动结果。
   */
  function handleMouseUp(): void {
    commitRowMove()
    clearMoveState()
  }

  /**
   * 从序号单元格开始一次鼠标模拟行移动。
   *
   * @param event - 原生鼠标按下事件
   * @param renderOptions - 当前序号单元格及树路径信息
   */
  function handleMouseDown(
    event: MouseEvent,
    renderOptions: RenderIndexCellOptions
  ): void {
    if (event.button !== 0 || typeof window === 'undefined')
      return
    event.preventDefault()
    clearMoveState()
    // 拖拽开始时取消当前编辑
    options.cancelEdit()
    const { column, rowData, rowIndex, rowKey, treeNode } = renderOptions
    sourceRowRef.value = {
      rowData,
      rowKey,
      treePath: createTreeRowPath(treeNode)
    }
    pointerClientX = event.clientX
    pointerClientY = event.clientY
    const sourceElement = event.currentTarget as HTMLElement
    const dragBoundaryElement = sourceElement.closest<HTMLElement>(
      `.${options.clsPrefixRef.value}-data-table`
    )
    dragTableElement = dragBoundaryElement
    dragTableElement?.classList.add(
      `${options.clsPrefixRef.value}-data-table--row-dragging`
    )
    previewElement = createRowDragPreview(
      options.clsPrefixRef.value,
      resolveRowDragText(column, rowData, rowIndex),
      sourceElement
    )
    indicatorElement = createRowDropIndicator(
      options.clsPrefixRef.value,
      sourceElement
    )
    if (dragBoundaryElement && previewElement) {
      const rect = dragBoundaryElement.getBoundingClientRect()
      dragPreviewBounds = {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: previewElement.offsetWidth,
        height: previewElement.offsetHeight
      }
    }
    updateRowDragPreview(
      previewElement,
      event.clientX,
      event.clientY,
      dragPreviewBounds
    )
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }

  /**
   * 生成当前表格行的移动状态类名、数据路径和定位属性。
   *
   * @param rowData - 当前行数据
   * @param rowKey - 当前行唯一标识
   * @param treeNode - 当前行 TreeMate 节点
   * @returns 可合并到表格行的属性
   */
  function getRowDragProps(
    rowData: RowData,
    rowKey: RowKey,
    treeNode: TmNode
  ): RowDragHTMLAttributes {
    const clsPrefix = options.clsPrefixRef.value
    const domRowKey = getDomRowKey(rowKey)
    rowByDomKey.set(domRowKey, {
      rowData,
      rowKey,
      treePath: createTreeRowPath(treeNode)
    })
    return {
      'data-row-drag-key': domRowKey,
      class: [
        sourceRowRef.value?.rowKey === rowKey
        && `${clsPrefix}-data-table-tr--row-dragging`
      ]
    }
  }

  /**
   * 渲染原生序号内容以及可选的鼠标移动句柄。
   *
   * @param renderOptions - 当前序号单元格信息
   * @returns 序号单元格内容
   */
  function renderIndexCell(renderOptions: RenderIndexCellOptions): VNodeChild {
    const { draggable, index } = renderOptions
    const clsPrefix = options.clsPrefixRef.value
    return (
      <div
        class={[
          `${clsPrefix}-data-table-index`,
          draggable && `${clsPrefix}-data-table-index--draggable`
        ]}
        aria-label={draggable ? `移动第 ${index} 行` : undefined}
        onMousedown={
          draggable
            ? event => handleMouseDown(event, renderOptions)
            : undefined
        }
      >
        <span class={`${clsPrefix}-data-table-index__number`}>{index}</span>
        {draggable ? (
          <span
            class={`${clsPrefix}-data-table-index__handle`}
            aria-hidden="true"
          >
            {Array.from({ length: 6 }, (_, dotIndex) => (
              <i key={dotIndex} />
            ))}
          </span>
        ) : null}
      </div>
    )
  }

  onBeforeUpdate(resetRowLookup)
  onUnmounted(clearMoveState)

  return { getRowDragProps, renderIndexCell }
}
