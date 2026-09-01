import type { Ref } from 'vue'
import { onMounted, onUnmounted, watch } from 'vue'

export interface CrossHoverOptions {
  containerRef: Ref<HTMLElement | null>
  enabled: Ref<boolean>
  clsPrefix: string
}

/**
 * 通过事件代理维护当前已渲染列的高亮 class，不触发 Vue 响应式更新。
 * 行高亮继续由 CSS :hover 负责。
 */
export function useCrossHover(options: CrossHoverOptions): void {
  let activeColumnKey: string | null = null
  let activeCells: HTMLElement[] = []
  let container: HTMLElement | null = null
  let frameId: number | null = null

  function clear(): void {
    for (const cell of activeCells) {
      cell.classList.remove(`${options.clsPrefix}-data-table-td--hover-column`)
      cell.classList.remove(`${options.clsPrefix}-data-table-th--hover-column`)
    }
    activeCells = []
    activeColumnKey = null
  }

  function handlePointerOver(event: PointerEvent): void {
    const target = event.target
    if (!(target instanceof Element) || !container)
      return
    const cell = target.closest<HTMLElement>('[data-col-key]')
    if (!cell || !container.contains(cell))
      return
    const related = event.relatedTarget
    if (related instanceof Element && related.closest('[data-col-key]') === cell)
      return
    const columnKey = cell.dataset.colKey
    if (columnKey === undefined || columnKey === activeColumnKey)
      return

    setColumn(columnKey)
  }

  function setColumn(columnKey: string): void {
    if (!container)
      return
    clear()
    activeColumnKey = columnKey
    const cells = container.querySelectorAll<HTMLElement>('[data-col-key]')
    for (const candidate of cells) {
      if (candidate.dataset.colKey !== columnKey)
        continue
      candidate.classList.add(
        candidate.tagName === 'TH'
          ? `${options.clsPrefix}-data-table-th--hover-column`
          : `${options.clsPrefix}-data-table-td--hover-column`
      )
      activeCells.push(candidate)
    }
  }

  function handlePointerLeave(): void {
    clear()
  }

  function handleScroll(): void {
    if (activeColumnKey === null || frameId !== null)
      return
    frameId = requestAnimationFrame(() => {
      frameId = null
      if (activeColumnKey !== null && container)
        setColumn(activeColumnKey)
    })
  }

  function attach(): void {
    if (container || !options.enabled.value)
      return
    container = options.containerRef.value
    if (!container)
      return
    container.addEventListener('pointerover', handlePointerOver)
    container.addEventListener('pointerleave', handlePointerLeave)
    container.addEventListener('scroll', handleScroll, true)
  }

  function detach(): void {
    if (!container)
      return
    container.removeEventListener('pointerover', handlePointerOver)
    container.removeEventListener('pointerleave', handlePointerLeave)
    container.removeEventListener('scroll', handleScroll, true)
    if (frameId !== null) {
      cancelAnimationFrame(frameId)
      frameId = null
    }
    clear()
    container = null
  }

  onMounted(() => {
    // 关闭时不注册 listener，也不查询 DOM。
    attach()
  })

  watch(options.enabled, (enabled) => {
    if (enabled)
      attach()
    else
      detach()
  })

  onUnmounted(() => {
    detach()
  })
}
