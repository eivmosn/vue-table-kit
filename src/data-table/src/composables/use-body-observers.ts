import type { Ref } from 'vue'
import type { ScrollbarInst } from '../../../_internal'
import type { VirtualListInst } from '../virtualization'
import type { BodyDataInfo } from './use-body-data'
import { computed, nextTick, onUnmounted, watch } from 'vue'

/** 正文观察器所需的响应式依赖。 */
export interface BodyObserversOptions {
  colsRef: Ref<Array<{ width: number }>>
  bodyDataRef: Ref<BodyDataInfo>
  virtualListRef: Ref<VirtualListInst | null>
  scrollbarInstRef: Ref<ScrollbarInst | null>
  shouldDisplayVirtualListRef: Ref<boolean>
  updateShowLineGap: () => void
}

/**
 * 注册正文列宽、数据和虚拟列表内容观察器。
 *
 * @param options - 正文响应式状态和同步回调
 */
export function useBodyObservers(options: BodyObserversOptions): void {
  const columnLayoutFingerprintRef = computedColumnFingerprint(options.colsRef)
  watch(columnLayoutFingerprintRef, () => {
    if (options.shouldDisplayVirtualListRef.value)
      options.virtualListRef.value?.remeasure()
  })
  watch(
    options.bodyDataRef,
    () => {
      void nextTick(() => {
        if (options.shouldDisplayVirtualListRef.value)
          options.scrollbarInstRef.value?.sync()
        options.updateShowLineGap()
      })
    },
    { flush: 'post' }
  )
  let contentResizeObserver: ResizeObserver | undefined
  watch(
    [options.virtualListRef, options.shouldDisplayVirtualListRef],
    () => {
      void nextTick(() => {
        contentResizeObserver?.disconnect()
        contentResizeObserver = undefined
        if (!options.shouldDisplayVirtualListRef.value || typeof ResizeObserver === 'undefined')
          return
        const content = options.virtualListRef.value?.itemsElRef
        if (!content)
          return
        contentResizeObserver = new ResizeObserver(() => options.scrollbarInstRef.value?.sync())
        contentResizeObserver.observe(content)
        options.scrollbarInstRef.value?.sync()
      })
    },
    { flush: 'post' }
  )
  onUnmounted(() => contentResizeObserver?.disconnect())
}

/** 创建叶子列宽指纹，避免无关变更触发行高重测。 */
function computedColumnFingerprint(colsRef: Ref<Array<{ width: number }>>): Ref<string> {
  return computed(() => {
    let total = 0
    for (const col of colsRef.value)
      total += col.width
    return `${colsRef.value.length}:${total}`
  })
}
