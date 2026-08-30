import type { VirtualListScrollToOptions } from '../types'

/** 虚拟列表滚动定位参数。 */
export interface CommonScrollToOptions {
  behavior?: ScrollBehavior
  debounce?: boolean
}

/** 虚拟列表支持的滚动定位方法集合。 */
export interface ScrollTo {
  (x: number, y: number): void
  (options: { left?: number, top?: number } & CommonScrollToOptions): void
  (options: { index: number } & CommonScrollToOptions): void
  (options: { key: string | number } & CommonScrollToOptions): void
  (options: { position: 'top' | 'bottom' } & CommonScrollToOptions): void
  (options: VirtualListScrollToOptions): void
}

/** 虚拟列表实例公开方法。 */
export interface VirtualListInst {
  listElRef: HTMLElement
  itemsElRef: HTMLElement | null
  scrollTo: ScrollTo
  remeasure: () => void
}
