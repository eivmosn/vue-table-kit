interface RowDragAutoScrollOptions {
  getContainer: () => HTMLElement | null
  getDragging: () => boolean
  getPointerClientY: () => number | null
  onScroll: () => void
}

const AUTO_SCROLL_EDGE_SIZE = 48
const AUTO_SCROLL_STEP = 2

/**
 * 创建拖拽期间的纵向边缘自动滚动控制器。
 *
 * @param options - 滚动容器、拖拽状态和滚动回调配置
 * @returns 自动滚动的启动与停止方法
 */
export function createRowDragAutoScroll(options: RowDragAutoScrollOptions): {
  start: () => void
  stop: () => void
} {
  let animationFrame: number | null = null

  /**
   * 停止当前自动滚动动画帧。
   */
  function stop(): void {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame)
      animationFrame = null
    }
  }

  /**
   * 根据鼠标纵向位置执行一帧低速自动滚动。
   */
  function runFrame(): void {
    animationFrame = null
    const container = options.getContainer()
    const clientY = options.getPointerClientY()
    if (!options.getDragging() || !container || clientY === null)
      return
    const { clientHeight, scrollHeight } = container
    if (scrollHeight <= clientHeight)
      return

    const rect = container.getBoundingClientRect()
    let deltaY = 0
    if (clientY >= rect.top && clientY <= rect.top + AUTO_SCROLL_EDGE_SIZE) {
      deltaY = -AUTO_SCROLL_STEP
    }
    else if (
      clientY <= rect.bottom
      && clientY >= rect.bottom - AUTO_SCROLL_EDGE_SIZE
    ) {
      deltaY = AUTO_SCROLL_STEP
    }
    if (deltaY === 0)
      return

    container.scrollTop = Math.min(
      scrollHeight - clientHeight,
      Math.max(0, container.scrollTop + deltaY)
    )
    options.onScroll()
    animationFrame = requestAnimationFrame(runFrame)
  }

  /**
   * 在尚未运行时启动自动滚动动画帧。
   */
  function start(): void {
    if (animationFrame === null)
      animationFrame = requestAnimationFrame(runFrame)
  }

  return { start, stop }
}
