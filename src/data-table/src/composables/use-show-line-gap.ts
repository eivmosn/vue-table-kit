import type { Ref } from 'vue'
import type { ScrollbarInst } from '../../../_internal'
import { nextTick, onUnmounted, ref, watch } from 'vue'

interface UseShowLineGapOptions {
  showLineKeysRef: Ref<ReadonlySet<string | number>>
  scrollbarRef: Ref<ScrollbarInst | null>
  getScrollContainer: () => HTMLElement | null
}

/**
 * 计算 showLine 延伸线需要补足的底部空白高度。
 *
 * @param options - showLine 列集合、滚动条实例和容器获取方法
 * @returns 当前需要补足的像素高度及主动刷新方法
 */
export function useShowLineGap(
  options: UseShowLineGapOptions
): { gapRef: Ref<number>, update: () => void } {
  const gapRef = ref(0)
  let resizeObserver: ResizeObserver | undefined

  /** 根据容器和内容高度更新底部空白。 */
  function update(): void {
    if (!options.showLineKeysRef.value.size)
      return
    const container = options.getScrollContainer()
    const content = options.scrollbarRef.value?.contentRef
    if (!container || !content)
      return
    gapRef.value = Math.max(0, container.clientHeight - content.offsetHeight)
  }

  watch(
    [options.scrollbarRef, () => options.showLineKeysRef.value.size],
    () => {
      void nextTick(() => {
        resizeObserver?.disconnect()
        resizeObserver = undefined
        if (!options.showLineKeysRef.value.size)
          return
        const container = options.getScrollContainer()
        const content = options.scrollbarRef.value?.contentRef
        if (!container || !content || typeof ResizeObserver === 'undefined')
          return
        resizeObserver = new ResizeObserver(update)
        resizeObserver.observe(container)
        resizeObserver.observe(content)
        update()
      })
    },
    { flush: 'post' }
  )
  onUnmounted(() => resizeObserver?.disconnect())
  return { gapRef, update }
}
