import type { Ref } from 'vue'
import type { ScrollbarInst } from '../../../_internal'
import type { RowKey } from '../interface'
import type { VirtualListInst } from '../virtualization'
import type { BodyDataInfo } from './use-body-data'
import { notifyRowHeightChange } from '../virtualization'

/** 正文虚拟列表和悬浮交互处理依赖。 */
export interface BodyVirtualHandlersOptions {
  virtualListRef: Ref<VirtualListInst | null>
  bodyDataRef: Ref<BodyDataInfo>
  hoverKeyRef: Ref<RowKey | null>
  scrollbarInstRef: Ref<ScrollbarInst | null>
  heightForRowRef: Ref<((row: Record<string, unknown>, index: number) => number) | undefined>
  handleTableBodyScroll: (event: Event) => void
  onResize?: (event: ResizeObserverEntry) => void
}

/**
 * 创建正文虚拟滚动、尺寸同步和表格悬浮处理函数。
 *
 * @param options - 虚拟列表实例、数据和滚动回调
 * @returns 正文交互处理方法
 */
export function useBodyVirtualHandlers(options: BodyVirtualHandlersOptions) {
  /** 清除表格当前悬浮行。 */
  function handleMouseleaveTable(): void {
    options.hoverKeyRef.value = null
  }

  /** 通过事件代理更新跨行单元格的悬浮行。 */
  function handleMouseoverTable(event: MouseEvent): void {
    if (!(event.target instanceof Element))
      return
    const row = event.target.closest<HTMLElement>('[data-n-row-index]')
    const rowIndex = Number(row?.dataset.nRowIndex)
    if (!Number.isInteger(rowIndex))
      return
    options.hoverKeyRef.value = options.bodyDataRef.value.displayedData[rowIndex]?.key ?? null
  }

  /** 获取虚拟列表滚动容器。 */
  function virtualListContainer(): HTMLElement | null {
    return options.virtualListRef.value?.listElRef || null
  }

  /** 获取虚拟列表内容容器。 */
  function virtualListContent(): HTMLElement | null {
    return options.virtualListRef.value?.itemsElRef || null
  }

  /** 处理虚拟列表滚动并同步外部滚动条。 */
  function handleVirtualListScroll(event: Event): void {
    options.handleTableBodyScroll(event)
    options.scrollbarInstRef.value?.sync()
  }

  /** 处理虚拟列表尺寸变化并同步外部滚动条。 */
  function handleVirtualListResize(event: ResizeObserverEntry): void {
    options.onResize?.(event)
    options.scrollbarInstRef.value?.sync()
  }

  /** 根据行标识仅重新测量当前可见行高度。 */
  function syncRowHeight(rowKey: RowKey): void {
    const virtualList = options.virtualListRef.value
    if (!virtualList || options.heightForRowRef.value !== undefined)
      return
    const bodyData = options.bodyDataRef.value
    let rowIndex = (bodyData.visibleRowNumberMap.get(rowKey) ?? 0) - 1
    if (bodyData.displayedData[rowIndex]?.key !== rowKey)
      rowIndex = bodyData.displayedData.findIndex(row => row.key === rowKey)
    if (rowIndex < 0)
      return
    const rowElement = virtualList.itemsElRef?.querySelector<HTMLElement>(`[data-n-row-index="${rowIndex}"]`)
    if (rowElement)
      notifyRowHeightChange(virtualList, rowKey, rowElement)
  }

  return {
    handleMouseleaveTable,
    handleMouseoverTable,
    virtualListContainer,
    virtualListContent,
    handleVirtualListScroll,
    handleVirtualListResize,
    syncRowHeight
  }
}
