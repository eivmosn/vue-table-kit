import type { Ref } from 'vue'
import type {
  VirtualListColumn,
  VirtualListRenderCol,
  VirtualListRenderItemWithCols
} from '../types'
import { computed, provide, ref } from 'vue'
import { xScrollInjectionKey } from './context'

/**
 * 横向滚动的列窗口计算。
 *
 * 用 Fenwick 树维护「列宽前缀和」，支持以 O(log n) 由 scrollLeft 定位可见列
 * 起始/结束索引。供纵向虚拟列表中的每一行复用同一列窗口。
 */
export function useXScroll(options: {
  columnsRef: Ref<VirtualListColumn[]>
  renderColRef: Ref<VirtualListRenderCol | undefined>
  renderItemWithColsRef: Ref<VirtualListRenderItemWithCols | undefined>
}): {
  listWidthRef: Ref<number>
  scrollLeftRef: Ref<number>
} {
  const { columnsRef } = options
  const listWidthRef = ref(0)
  const scrollLeftRef = ref(0)

  const columnLeftsRef = computed(() => {
    const columns = columnsRef.value
    const lefts = new Float64Array(columns.length + 1)
    columns.forEach((column, index) => {
      lefts[index + 1] = lefts[index] + column.width
    })
    return lefts
  })

  function getBound(lefts: Float64Array, threshold: number): number {
    let low = 0
    let high = lefts.length - 1
    while (low < high) {
      const mid = Math.ceil((low + high) / 2)
      if (lefts[mid] <= threshold)
        low = mid
      else
        high = mid - 1
    }
    return low
  }

  const startIndexRef = computed(() => {
    return Math.max(getBound(columnLeftsRef.value, scrollLeftRef.value) - 1, 0)
  })

  const endIndexRef = computed(() => {
    if (columnsRef.value.length === 0)
      return 0
    return Math.min(
      getBound(
        columnLeftsRef.value,
        scrollLeftRef.value + listWidthRef.value
      ) + 1,
      columnsRef.value.length - 1
    )
  })

  function getLeft(index: number): number {
    return columnLeftsRef.value[index] ?? 0
  }

  provide(xScrollInjectionKey, {
    startIndexRef,
    endIndexRef,
    columnsRef,
    renderColRef: options.renderColRef,
    renderItemWithColsRef: options.renderItemWithColsRef,
    getLeft
  })

  return {
    listWidthRef,
    scrollLeftRef
  }
}
