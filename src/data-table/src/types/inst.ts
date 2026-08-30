import type { Ref } from 'vue'
import type { MergedScrollOptions } from '../../../_internal/scrollbar/src/interface'
import type { ScrollTo as InternalScrollbarScrollTo } from '../../../_internal/scrollbar/src/Scrollbar'
import type {
  VirtualListInst,
  VirtualListScrollTo,
  VirtualListScrollToOptions
} from '../virtualization'
import type { InternalRowData, RowData, RowKey } from './basic'

export type DataTableOnLoad = (node: RowData) => Promise<void>

export type DataTableScrollTo = InternalScrollbarScrollTo & VirtualListScrollTo

/**
 * 内部滚动转发的实现签名。
 *
 * 公开签名保持多重重载（DataTableScrollTo），内部实现收敛为联合参数，
 * 仅在各实例方法的边界处做一次性类型对齐。
 */
export type DataTableScrollToImpl = (
  options: MergedScrollOptions | VirtualListScrollToOptions | number,
  y?: number
) => void

export interface MainTableRef {
  getHeaderElement: () => HTMLElement | null
  getBodyElement: () => HTMLElement | null
  getSummaryElements: () => HTMLElement[]
  syncRowHeight: (rowKey: RowKey) => void
  scrollTo: DataTableScrollToImpl
}

export interface MainTableBodyRef {
  getScrollContainer: () => HTMLElement | null
  syncRowHeight: (rowKey: RowKey) => void
  scrollTo: DataTableScrollToImpl
}

export interface MainTableHeaderRef {
  $el: HTMLElement | null
  virtualListRef: Ref<VirtualListInst | null>
}

export interface MainTableSummaryRef {
  getScrollContainer: () => HTMLElement | null
}

export interface DataTableInst {
  scrollTo: DataTableScrollTo
  syncRowHeight: (rowKey: RowKey) => void
  getCurrentPageData: () => InternalRowData[]
}
