import type { Ref } from 'vue'
import type { ScrollbarInst } from '../../../_internal'
import type { MergedScrollOptions } from '../../../_internal/scrollbar/src/interface'
import type {
  DataTableScrollToImpl,
  MainTableBodyRef
} from '../interface'
import type {
  VirtualListInst,
  VirtualListScrollToOptions
} from '../virtualization'

/** 正文滚动 API 的依赖。 */
export interface BodyScrollApiOptions {
  virtualListRef: Ref<VirtualListInst | null>
  scrollbarInstRef: Ref<ScrollbarInst | null>
  virtualScrollRef: Ref<boolean>
  virtualListContainer: () => HTMLElement | null
  getVirtualScrollContainer: () => boolean
}

/**
 * 创建正文滚动容器和公开滚动方法。
 *
 * @param options - 虚拟列表、滚动条和滚动模式依赖
 * @returns 滚动容器查询与公开 API
 */
export function useBodyScrollApi(options: BodyScrollApiOptions): Pick<MainTableBodyRef, 'getScrollContainer' | 'scrollTo'> {
  /** 获取当前实际滚动容器。 */
  function getScrollContainer(): HTMLElement | null {
    if (options.getVirtualScrollContainer())
      return options.virtualListContainer()
    return options.scrollbarInstRef.value?.containerRef || null
  }

  /**
   * 滚动到指定坐标、行索引或行标识。
   *
   * 虚拟列表与滚动条的公开 scrollTo 均为重载签名，转发时收敛为
   * 联合参数实现签名（DataTableScrollToImpl）。
   */
  function scrollTo(
    arg0: MergedScrollOptions | VirtualListScrollToOptions | number,
    arg1?: number
  ): void {
    if (options.virtualScrollRef.value) {
      const virtualListScrollTo = options.virtualListRef.value?.scrollTo as DataTableScrollToImpl | undefined
      virtualListScrollTo?.(arg0, arg1)
    }
    else {
      const scrollbarScrollTo = options.scrollbarInstRef.value?.scrollTo as DataTableScrollToImpl | undefined
      scrollbarScrollTo?.(arg0, arg1)
    }
  }

  return { getScrollContainer, scrollTo }
}
