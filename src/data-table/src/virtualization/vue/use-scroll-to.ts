import type { Ref } from 'vue'
import type { VariableHeightIndex } from '../core/variable-height'
import type { VirtualListScrollToOptions } from '../types'
import type { ScrollTo } from './virtual-list-types'

/** 虚拟列表滚动定位所需的依赖。 */
export interface ScrollToContext {
  listElRef: Ref<HTMLElement | null>
  keyToIndexRef: Ref<Map<string | number, number>>
  heightIndex: VariableHeightIndex
  getPaddingTopPx: () => number
}

/**
 * 创建虚拟列表滚动定位 API。
 *
 * 内部维护滚动锚点状态（供行高变化时判断是否需要补偿滚动），
 * 逻辑与原 VirtualList 组件内的实现一一对应。
 */
export function createScrollTo(context: ScrollToContext) {
  const {
    listElRef,
    keyToIndexRef,
    heightIndex,
    getPaddingTopPx
  } = context

  let anchorIndex: number | undefined
  let anchorTimerId: number | null = null

  const scrollTo: ScrollTo = (
    options: VirtualListScrollToOptions | number,
    y?: number
  ): void => {
    if (typeof options === 'number') {
      scrollToPosition(options, y, 'auto')
      return
    }
    const {
      left,
      top,
      index,
      key,
      position,
      behavior,
      debounce = true
    } = options
    if (left !== undefined || top !== undefined) {
      scrollToPosition(left, top, behavior)
    }
    else if (index !== undefined) {
      scrollToIndex(index, behavior, debounce)
    }
    else if (key !== undefined) {
      const toIndex = keyToIndexRef.value.get(key)
      if (toIndex !== undefined)
        scrollToIndex(toIndex, behavior, debounce)
    }
    else if (position === 'bottom') {
      scrollToPosition(0, Number.MAX_SAFE_INTEGER, behavior)
    }
    else if (position === 'top') {
      scrollToPosition(0, 0, behavior)
    }
  }

  function scrollToIndex(
    index: number,
    behavior: ScrollToOptions['behavior'],
    debounce: boolean
  ): void {
    const listEl = listElRef.value
    if (listEl == null)
      return
    const targetTop = heightIndex.offsetOf(index) + getPaddingTopPx()
    if (!debounce) {
      listEl.scrollTo({
        left: 0,
        top: targetTop,
        behavior
      })
    }
    else {
      anchorIndex = index
      if (anchorTimerId !== null)
        window.clearTimeout(anchorTimerId)
      anchorTimerId = window.setTimeout(() => {
        anchorIndex = undefined
        anchorTimerId = null
      }, 16)

      const { scrollTop, offsetHeight } = listEl
      if (targetTop > scrollTop) {
        const itemSize = heightIndex.getHeight(index)
        if (targetTop + itemSize <= scrollTop + offsetHeight) {
          // do nothing
        }
        else {
          listEl.scrollTo({
            left: 0,
            top: targetTop + itemSize - offsetHeight,
            behavior
          })
        }
      }
      else {
        listEl.scrollTo({
          left: 0,
          top: targetTop,
          behavior
        })
      }
    }
  }

  function scrollToPosition(
    left: number | undefined,
    top: number | undefined,
    behavior: ScrollToOptions['behavior']
  ): void {
    const listEl = listElRef.value
    if (listEl == null)
      return
    listEl.scrollTo({ left, top, behavior })
  }

  /** 当前滚动锚点索引（无锚点时为 undefined）。 */
  function getAnchorIndex(): number | undefined {
    return anchorIndex
  }

  return {
    scrollTo,
    getAnchorIndex
  }
}
