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
      // 每秒滚动的像素数：数值越大滚动越快。默认 50px/s 的平缓速度，
      // 既能看清内容又不会像旧默认（间隔 1200ms）那样几乎静止。
      speed: Math.max(1, config.speed ?? 50),
      loop: config.loop ?? false,
      hoverable: config.hoverable ?? true
    }
  })

  let animationFrame: number | null = null
  let lastTime = 0
  let paused = false
  let loopResetPending = false
  let container: HTMLElement | null = null
  // 每帧位移的小数累积器：speed 较小时每帧不足 1px，直接赋值 scrollTop
  // 会被部分浏览器取整吞掉（Firefox 等），凑满 1px 再应用保证平滑滚动
  let fractionalScroll = 0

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
    fractionalScroll = 0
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
    if (!paused && config.speed > 0) {
      const maxScrollTop = container.scrollHeight - container.clientHeight
      if (maxScrollTop <= 0 && !config.loop) {
        stop()
        return
      }
      if (maxScrollTop > 0) {
        // speed 语义：每秒滚动像素数，按帧间隔折算本帧位移，
        // 小数部分累积到满 1px 再应用
        fractionalScroll += config.speed * elapsed / 1000
        const step = Math.floor(fractionalScroll)
        if (step > 0) {
          fractionalScroll -= step
          const nextTop = container.scrollTop + step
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
