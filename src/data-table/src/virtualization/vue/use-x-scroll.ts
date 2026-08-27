import type { Ref } from 'vue'
import type {
  VirtualListColumn,
  VirtualListRenderCol,
  VirtualListRenderItemWithCols
} from '../types'
import { computed, provide, ref } from 'vue'
import { FinweckTree } from '../core/finweck-tree'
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

  const xFinweckTreeRef = computed(() => {
    const columns = columnsRef.value
    if (columns.length === 0)
      return null
    const tree = new FinweckTree(columns.length, 0)
    columns.forEach((column, index) => {
      tree.add(index, column.width)
    })
    return tree
  })

  const startIndexRef = computed(() => {
    const tree = xFinweckTreeRef.value
    if (tree !== null)
      return Math.max(tree.getBound(scrollLeftRef.value) - 1, 0)
    return 0
  })

  const endIndexRef = computed(() => {
    const tree = xFinweckTreeRef.value
    if (tree !== null) {
      return Math.min(
        tree.getBound(scrollLeftRef.value + listWidthRef.value) + 1,
        columnsRef.value.length - 1
      )
    }
    return 0
  })

  function getLeft(index: number): number {
    const tree = xFinweckTreeRef.value
    if (tree !== null)
      return tree.sum(index)
    return 0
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
