import type { VirtualListInst, VirtualListScrollTo } from 'vueuc'
import type { RowKey } from '../interface'
import { VirtualList, VResizeObserver, VVirtualList } from 'vueuc'

export { VirtualList, VResizeObserver, VVirtualList }
export type { VirtualListInst, VirtualListScrollTo }

interface ResizableVirtualListInst extends VirtualListInst {
  handleItemResize?: (key: RowKey, entry: ResizeObserverEntry) => void
}

interface ViewportVirtualListInst extends VirtualListInst {
  keyToIndex?: Map<RowKey, number>
  viewportItems?: Array<{ key: RowKey }>
}

/**
 * 获取 vueuc 当前实际渲染窗口的首行索引。
 *
 * 该索引用于在跨行 owner 已离开窗口时选择唯一的可见承载行，避免为每个
 * covered 行创建空单元格。
 *
 * @param instance - 当前虚拟列表实例
 * @returns 当前渲染窗口首行索引，未挂载时返回零
 */
export function getVueucViewportStartIndex(
  instance: VirtualListInst | null
): number {
  const viewportInstance = instance as ViewportVirtualListInst | null
  const firstItem = viewportInstance?.viewportItems?.[0]
  if (!firstItem)
    return 0
  return viewportInstance.keyToIndex?.get(firstItem.key) ?? 0
}

/**
 * 通知 vueuc 仅重新计算指定可见行的高度。
 *
 * 适配层隔离第三方实例的内部方法，表格其他模块只传入 rowKey 和行元素。
 *
 * @param instance - vueuc 虚拟列表实例
 * @param rowKey - 需要重新测量的数据行标识
 * @param rowElement - 当前可见行元素
 */
export function syncVueucRowHeight(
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
