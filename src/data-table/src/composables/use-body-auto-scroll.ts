import type { ComputedRef, Ref } from 'vue'
import type { DataTableAutoScrollOptions } from '../interface'
import { computed, nextTick, onMounted, onUnmounted, watch } from 'vue'

interface UseBodyAutoScrollOptions {
  autoScrollRef: Ref<boolean | DataTableAutoScrollOptions | undefined>
  enabledRef: ComputedRef<boolean>
  getScrollContainer: () => HTMLElement | null
}

/**
 * 管理表格正文的自动滚动生命周期与动画帧。
 *
 * @param options - 自动滚动配置、启用状态和滚动容器获取方法
 */
export function useBodyAutoScroll(
  options: UseBodyAutoScrollOptions
): void {
  const autoScrollOptionsRef = computed(() => {
    const value = options.autoScrollRef.value
    if (!value)
      return null
    const config = value === true ? {} : value
    return {
      speed: Math.max(1, config.speed ?? 1200),
      scrollTop: Math.max(0, config.scrollTop ?? 40),
      loop: config.loop ?? false,
      hoverable: config.hoverable ?? true
    }
  })

  let animationFrame: number | null = null
  let lastTime = 0
  let paused = false
  let loopResetPending = false
  let container: HTMLElement | null = null

  /** 暂停自动滚动动画。 */
  function pause(): void {
    paused = true
  }

  /** 恢复自动滚动动画。 */
  function resume(): void {
    paused = false
  }

  /** 移除容器上的悬停监听器。 */
  function removeHoverListeners(): void {
    if (!container)
      return
    container.removeEventListener('mouseenter', pause)
    container.removeEventListener('mouseleave', resume)
    container = null
  }

  /** 停止当前动画帧并清理自动滚动状态。 */
  function stop(): void {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame)
      animationFrame = null
    }
    lastTime = 0
    loopResetPending = false
    removeHoverListeners()
  }

  /** 执行单帧滚动并安排下一帧。 */
  function run(now: number): void {
    const config = autoScrollOptionsRef.value
    if (!config || !container) {
      stop()
      return
    }
    if (lastTime === 0)
      lastTime = now
    const elapsed = Math.min(100, now - lastTime)
    lastTime = now
    if (loopResetPending) {
      loopResetPending = false
      animationFrame = requestAnimationFrame(run)
      return
    }
    if (!paused && config.scrollTop > 0) {
      const maxScrollTop = container.scrollHeight - container.clientHeight
      if (maxScrollTop <= 0 && !config.loop) {
        stop()
        return
      }
      if (maxScrollTop > 0) {
        const distance = config.scrollTop * elapsed / config.speed
        const nextTop = container.scrollTop + distance
        if (nextTop >= maxScrollTop) {
          if (config.loop) {
            container.scrollTop = 0
            loopResetPending = true
          }
          else {
            container.scrollTop = maxScrollTop
            stop()
            return
          }
        }
        else {
          container.scrollTop = nextTop
        }
      }
    }
    animationFrame = requestAnimationFrame(run)
  }

  /** 根据最新配置启动自动滚动。 */
  function start(): void {
    stop()
    if (!autoScrollOptionsRef.value || typeof window === 'undefined')
      return
    container = options.getScrollContainer()
    if (!container)
      return
    paused = false
    if (autoScrollOptionsRef.value.hoverable) {
      container.addEventListener('mouseenter', pause)
      container.addEventListener('mouseleave', resume)
    }
    animationFrame = requestAnimationFrame(run)
  }

  watch(
    [autoScrollOptionsRef, options.enabledRef],
    () => void nextTick(start),
    { deep: true, flush: 'post', immediate: true }
  )
  onMounted(() => void nextTick(start))
  onUnmounted(stop)
}
