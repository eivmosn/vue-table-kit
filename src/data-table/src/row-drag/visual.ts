import type { RowDropPlacement } from './interface'

export interface RowDragPreviewBounds {
  left: number
  top: number
  right: number
  bottom: number
  width: number
  height: number
}

/**
 * 创建跟随鼠标移动的实色胶囊元素。
 *
 * @param clsPrefix - 当前组件类名前缀
 * @param text - 当前胶囊完整文案
 * @param sourceElement - 触发移动的序号元素
 * @returns 已挂载到表格中的胶囊元素
 */
export function createRowDragPreview(
  clsPrefix: string,
  text: string,
  sourceElement: HTMLElement
): HTMLElement | null {
  if (typeof document === 'undefined')
    return null
  const preview = document.createElement('div')
  preview.className = `${clsPrefix}-data-table-row-drag-preview`
  preview.textContent = text
  const table = sourceElement.closest(`.${clsPrefix}-data-table`)
  ;(table || document.body).appendChild(preview)
  return preview
}

/**
 * 创建全表唯一的行移动落点指示元素。
 *
 * @param clsPrefix - 当前组件类名前缀
 * @param sourceElement - 触发行移动的序号元素
 * @returns 已挂载到表格中的指示元素
 */
export function createRowDropIndicator(
  clsPrefix: string,
  sourceElement: HTMLElement
): HTMLElement | null {
  if (typeof document === 'undefined')
    return null
  const indicator = document.createElement('div')
  indicator.className = `${clsPrefix}-data-table-row-drag-indicator`
  const table = sourceElement.closest(`.${clsPrefix}-data-table`)
  ;(table || document.body).appendChild(indicator)
  return indicator
}

/**
 * 更新胶囊在视口中的位置。
 *
 * @param preview - 当前拖拽胶囊元素
 * @param clientX - 鼠标相对视口的横向坐标
 * @param clientY - 鼠标相对视口的纵向坐标
 */
export function updateRowDragPreview(
  preview: HTMLElement | null,
  clientX: number,
  clientY: number,
  bounds?: RowDragPreviewBounds
): void {
  if (!preview)
    return
  let left = clientX + 4
  let top = clientY + 4
  if (bounds) {
    left = Math.min(
      Math.max(bounds.left, left),
      Math.max(bounds.left, bounds.right - bounds.width)
    )
    top = Math.min(
      Math.max(bounds.top, top),
      Math.max(bounds.top, bounds.bottom - bounds.height)
    )
  }
  preview.style.transform = `translate3d(${left}px, ${top}px, 0)`
}

/**
 * 隐藏当前落点指示元素。
 *
 * @param indicator - 当前落点指示元素
 */
export function hideRowDropIndicator(indicator: HTMLElement | null): void {
  if (indicator)
    indicator.style.opacity = '0'
}

/**
 * 按目标行和投放类型更新落点指示元素。
 *
 * @param indicator - 当前落点指示元素
 * @param rowElement - 当前目标表格行元素
 * @param container - 表格纵向滚动容器
 * @param placement - 当前投放位置
 * @param clsPrefix - 当前组件类名前缀
 */
export function updateRowDropIndicator(
  indicator: HTMLElement | null,
  rowElement: HTMLElement,
  container: HTMLElement | null,
  placement: RowDropPlacement,
  clsPrefix: string
): void {
  if (!indicator || !container)
    return
  const rowRect = rowElement.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()
  const inside = placement === 'inside'
  const rawTop = placement === 'after' ? rowRect.bottom : rowRect.top
  const top = Math.min(
    containerRect.bottom,
    Math.max(containerRect.top, rawTop)
  )
  indicator.classList.toggle(
    `${clsPrefix}-data-table-row-drag-indicator--inside`,
    inside
  )
  indicator.style.width = `${containerRect.width}px`
  indicator.style.height = inside
    ? `${Math.max(2, Math.min(containerRect.bottom, rowRect.bottom) - top)}px`
    : '2px'
  indicator.style.opacity = '1'
  indicator.style.transform = `translate3d(${containerRect.left}px, ${inside ? top : top - 1}px, 0)`
}
