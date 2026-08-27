import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type {
  VirtualListColumn,
  VirtualListRenderCol,
  VirtualListRenderItemWithCols
} from '../types'

export const xScrollInjectionKey = 'VirtualListXScroll' as unknown as InjectionKey<{
  startIndexRef: ComputedRef<number>
  endIndexRef: ComputedRef<number>
  columnsRef: Ref<VirtualListColumn[]>
  renderColRef: Ref<VirtualListRenderCol | undefined>
  renderItemWithColsRef: Ref<VirtualListRenderItemWithCols | undefined>
  getLeft: (index: number) => number
}>
