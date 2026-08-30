import type { Ref } from 'vue'
import type { MergedScrollOptions, ScrollBy, ScrollTo } from './interface'

/** 滚动 API 与状态同步所需的依赖。 */
export interface ScrollbarApiContext {
  getScrollable: () => boolean
  getUseUnifiedContainer: () => boolean
  mergedContainerRef: Ref<HTMLElement | null | undefined>
  mergedContentRef: Ref<HTMLElement | null | undefined>
  xRailRef: Ref<HTMLElement | null>
  yRailRef: Ref<HTMLElement | null>
  contentHeightRef: Ref<number | null>
  contentWidthRef: Ref<number | null>
  containerHeightRef: Ref<number | null>
  containerWidthRef: Ref<number | null>
  xRailSizeRef: Ref<number | null>
  yRailSizeRef: Ref<number | null>
  containerScrollTopRef: Ref<number>
  containerScrollLeftRef: Ref<number>
}

/** 创建滚动定位 API 与状态同步方法，逻辑与原组件内实现一一对应。 */
export function createScrollbarApi(context: ScrollbarApiContext) {
  const {
    getScrollable,
    getUseUnifiedContainer,
    mergedContainerRef,
    mergedContentRef,
    xRailRef,
    yRailRef,
    contentHeightRef,
    contentWidthRef,
    containerHeightRef,
    containerWidthRef,
    xRailSizeRef,
    yRailSizeRef,
    containerScrollTopRef,
    containerScrollLeftRef
  } = context

  const scrollTo: ScrollTo = (
    options: MergedScrollOptions | number,
    y?: number
  ): void => {
    if (!getScrollable())
      return
    if (typeof options === 'number') {
      scrollToPosition(options, y ?? 0, 0, false, 'auto')
      return
    }
    const {
      left,
      top,
      index,
      elSize,
      position,
      behavior,
      el,
      debounce = true
    } = options
    if (left !== undefined || top !== undefined) {
      scrollToPosition(left ?? 0, top ?? 0, 0, false, behavior)
    }
    if (el !== undefined) {
      scrollToPosition(0, el.offsetTop, el.offsetHeight, debounce, behavior)
    }
    else if (index !== undefined && elSize !== undefined) {
      scrollToPosition(0, index * elSize, elSize, debounce, behavior)
    }
    else if (position === 'bottom') {
      scrollToPosition(0, Number.MAX_SAFE_INTEGER, 0, false, behavior)
    }
    else if (position === 'top') {
      scrollToPosition(0, 0, 0, false, behavior)
    }
  }

  const scrollBy: ScrollBy = (
    options: ScrollOptions | number,
    y?: number
  ): void => {
    if (!getScrollable())
      return
    const { value: container } = mergedContainerRef
    if (!container)
      return
    if (typeof options === 'object') {
      container.scrollBy(options)
    }
    else {
      container.scrollBy(options, y || 0)
    }
  }
  function scrollToPosition(
    left: number,
    top: number,
    elSize: number,
    debounce: boolean,
    behavior?: ScrollBehavior
  ): void {
    const { value: container } = mergedContainerRef
    if (!container)
      return
    if (debounce) {
      const { scrollTop, offsetHeight } = container
      if (top > scrollTop) {
        if (top + elSize <= scrollTop + offsetHeight) {
          // do nothing
        }
        else {
          container.scrollTo({
            left,
            top: top + elSize - offsetHeight,
            behavior
          })
        }
        return
      }
    }
    container.scrollTo({
      left,
      top,
      behavior
    })
  }
  function syncScrollState(): void {
    // only collect scroll state, do not trigger any dom event
    const { value: container } = mergedContainerRef
    if (container) {
      // Short-circuit identical values to avoid triggering dependent
      // computeds (yBarTopRef / xBarLeftRef / their px variants) and the
      // subsequent rail re-render on every scroll event, which fires far
      // more often than the scroll position actually changes (trackpads,
      // inertial scrolling, fractional sub-pixel deltas).
      const scrollTop = container.scrollTop
      if (scrollTop !== containerScrollTopRef.value)
        containerScrollTopRef.value = scrollTop
      const scrollLeft = container.scrollLeft
      if (scrollLeft !== containerScrollLeftRef.value)
        containerScrollLeftRef.value = scrollLeft
    }
  }
  function syncPositionState(): void {
    // only collect position state, do not trigger any dom event
    // Don't use getClientBoundingRect because element may be scale transformed
    // Read all offset* first, then write all refs, to avoid interleaved
    // read-write layout thrashing across the six forced reflows.
    const { value: content } = mergedContentRef
    const { value: container } = mergedContainerRef
    const { value: xRailEl } = xRailRef
    const { value: yRailEl } = yRailRef
    const contentHeight = content ? content.offsetHeight : null
    const contentWidth = content ? content.offsetWidth : null
    const containerHeight = container ? container.offsetHeight : null
    const containerWidth = container ? container.offsetWidth : null
    const xRailSize = xRailEl ? xRailEl.offsetWidth : null
    const yRailSize = yRailEl ? yRailEl.offsetHeight : null
    contentHeightRef.value = contentHeight
    contentWidthRef.value = contentWidth
    containerHeightRef.value = containerHeight
    containerWidthRef.value = containerWidth
    xRailSizeRef.value = xRailSize
    yRailSizeRef.value = yRailSize
  }
  /**
   * Sometimes there's only one element that we can scroll,
   * For example for textarea, there won't be a content element.
   */
  function syncUnifiedContainer(): void {
    const { value: container } = mergedContainerRef
    const { value: xRailEl } = xRailRef
    const { value: yRailEl } = yRailRef
    // Read everything first to avoid interleaved read-write reflows.
    const scrollTop = container?.scrollTop ?? null
    const scrollLeft = container?.scrollLeft ?? null
    const containerHeight = container ? container.offsetHeight : null
    const containerWidth = container ? container.offsetWidth : null
    const contentHeight = container ? container.scrollHeight : null
    const contentWidth = container ? container.scrollWidth : null
    const xRailSize = xRailEl ? xRailEl.offsetWidth : null
    const yRailSize = yRailEl ? yRailEl.offsetHeight : null
    if (container) {
      containerScrollTopRef.value = scrollTop as number
      containerScrollLeftRef.value = scrollLeft as number
      containerHeightRef.value = containerHeight
      containerWidthRef.value = containerWidth
      contentHeightRef.value = contentHeight
      contentWidthRef.value = contentWidth
    }
    xRailSizeRef.value = xRailSize
    yRailSizeRef.value = yRailSize
  }
  function sync(): void {
    if (!getScrollable())
      return
    if (getUseUnifiedContainer()) {
      syncUnifiedContainer()
    }
    else {
      syncPositionState()
      syncScrollState()
    }
  }

  return {
    scrollTo,
    scrollBy,
    sync,
    syncScrollState,
    syncPositionState,
    syncUnifiedContainer
  }
}
