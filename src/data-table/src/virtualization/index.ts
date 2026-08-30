import type { RowKey } from '../interface'
import type { VirtualListInst } from './vue/virtual-list-types'
import { ResizeObserver } from '../../../_internal'

export { default as VirtualList } from './vue/VirtualList'
export { ResizeObserver }
export type {
  CommonScrollToOptions,
  VirtualListInst,
  ScrollTo as VirtualListScrollTo
} from './vue/virtual-list-types'
export type {
  VirtualListColumn,
  VirtualListItemData,
  VirtualListRenderCol,
  VirtualListRenderItemWithCols,
  VirtualListScrollToOptions
} from './types'

interface ResizableVirtualListInst extends VirtualListInst {
  handleItemResize?: (key: RowKey, entry: ResizeObserverEntry) => void
}

interface ViewportVirtualListInst extends VirtualListInst {
  keyToIndex?: Map<RowKey, number>
  viewportItems?: Array<{ key: RowKey }>
}

/**
 * 获取当前实际渲染窗口的首行索引。
 *
 * 该索引用于在跨行 owner 已离开窗口时选择唯一的可见承载行，避免为每个
 * covered 行创建空单元格。
 */
export function getViewportStartIndex(
  instance: VirtualListInst | null
): number {
  const viewportInstance = instance as ViewportVirtualListInst | null
  const firstItem = viewportInstance?.viewportItems?.[0]
  if (!firstItem)
    return 0
  return viewportInstance.keyToIndex?.get(firstItem.key) ?? 0
}

/**
 * 通知虚拟列表仅重新计算指定可见行的高度。
 */
export function notifyRowHeightChange(
  instance: VirtualListInst,
  rowKey: RowKey,
  rowElement: HTMLElement
): void {
  const height = rowElement.getBoundingClientRect().height
  const entry = {
    target: rowElement,
    contentRect: { height },
    borderBoxSize: [{ blockSize: height }]
  } as unknown as ResizeObserverEntry
  ;(instance as ResizableVirtualListInst).handleItemResize?.(rowKey, entry)
}
