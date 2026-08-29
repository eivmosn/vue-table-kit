import type { CSSProperties, PropType } from 'vue'
import { off, on } from 'evtd'
import {
  computed,
  defineComponent,
  Fragment,
  h,
  inject,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  Teleport
} from 'vue'
import { dataTableInjectionKey } from '../interface'

export interface ColumnResizePreview {
  displacementX: number
  width: number
  layoutWidth: number
}

const RESIZE_DRAG_THRESHOLD = 3
// 胶囊与竖线之间的固定间隙，以及胶囊贴近表格左右边缘时的提前量
const LABEL_GAP = 8
const EDGE_MARGIN = 4

export default defineComponent({
  name: 'ColumnResizeButton',
  props: {
    onResizeStart: Function as PropType<
      () => ColumnResizePreview | undefined
    >,
    onResize: Function as PropType<
      (displacementX: number) => ColumnResizePreview | undefined
    >,
    onResizeEnd: Function as PropType<(displacementX: number) => void>
  },
  setup(props) {
    const { mergedClsPrefixRef, mergedThemeRef } = inject(
      dataTableInjectionKey
    )!
    const activeRef = shallowRef(false)
    const previewWidthRef = shallowRef(0)
    const indicatorLeftRef = shallowRef(0)
    const indicatorTopRef = shallowRef(0)
    const indicatorHeightRef = shallowRef(0)
    // 宽度胶囊自身的位置（跟随鼠标，独立于受列宽约束的竖线）
    const labelLeftRef = shallowRef(0)
    const labelTopRef = shallowRef(0)
    // 表格容器的边界，用于把宽度胶囊约束在容器内
    const wrapperLeftRef = shallowRef(0)
    const wrapperRightRef = shallowRef(0)
    const wrapperTopRef = shallowRef(0)
    const wrapperBottomRef = shallowRef(0)
    // 胶囊相对鼠标的水平方向：false = 鼠标右侧，true = 鼠标左侧（翻转）
    const labelFlippedRef = shallowRef(false)
    const labelElRef = shallowRef<HTMLElement | null>(null)
    // 胶囊宽高：响应式 + 用 ResizeObserver 实时追踪（文字宽度会随时变化，
    // 例如「宽: 1877 像素」变长，不能只在首次测量一次就用缓存值）。
    const labelWidthRef = shallowRef(0)
    const labelHeightRef = shallowRef(0)
    let labelResizeObserver: ResizeObserver | null = null
    let startX = 0
    let startBoundaryX = 0
    let pressed = false
    let resizeTarget: HTMLElement | null = null
    // 最近一次鼠标纵向坐标，供胶囊尺寸变化后重新定位时使用
    let lastMouseY = 0
    // rAF 合并拖拽重活：mousemove 可能以远超刷新率的频率触发（1000Hz 鼠标/
    // 触控板），而浏览器一帧只绘制一次，中间的重算全部浪费。把「计算列宽预览 +
    // 更新竖线/胶囊位置」合并到一帧一次，与绘制对齐。
    let dragFrameId: number | null = null
    let pendingMouseX = 0
    let pendingMouseY = 0

    /**
     * 获取鼠标事件的横向视口坐标。
     *
     * @param event - 当前鼠标事件
     * @returns 鼠标相对于视口左侧的位置
     */
    function getMouseX(event: MouseEvent): number {
      return event.clientX
    }

    /** 移除列宽拖拽期间注册的全局鼠标事件。 */
    function removeWindowListeners(): void {
      off('mousemove', window, handleMousemove)
      off('mouseup', window, handleMouseup)
    }

    /** 清理尚未开始或已经结束的拖拽状态。 */
    function resetResizeState(): void {
      pressed = false
      resizeTarget = null
      activeRef.value = false
      labelResizeObserver?.disconnect()
      labelResizeObserver = null
      // 取消尚未执行的拖拽帧，避免 mouseup 后残留的下一帧误提交/误更新
      if (dragFrameId !== null) {
        cancelAnimationFrame(dragFrameId)
        dragFrameId = null
      }
      removeWindowListeners()
    }

    /**
     * 根据拖拽手柄更新指示线的初始位置和高度。
     *
     * @param target - 当前列的拖拽手柄元素
     */
    function syncIndicatorBounds(target: HTMLElement): void {
      const cell = target.parentElement
      const tableWrapper = target.closest(
        `.${mergedClsPrefixRef.value}-data-table-wrapper`
      )
      const cellRect = cell?.getBoundingClientRect()
      const wrapperRect = tableWrapper?.getBoundingClientRect()
      startBoundaryX = cellRect?.right ?? target.getBoundingClientRect().right
      indicatorLeftRef.value = startBoundaryX
      indicatorTopRef.value = wrapperRect?.top ?? 0
      indicatorHeightRef.value = wrapperRect?.height ?? 0
      wrapperLeftRef.value = wrapperRect?.left ?? 0
      wrapperRightRef.value = wrapperRect?.right ?? 0
      wrapperTopRef.value = wrapperRect?.top ?? 0
      wrapperBottomRef.value = wrapperRect?.bottom ?? 0
    }

    /**
     * 开始列宽拖拽并显示指示线。
     *
     * @param event - 手柄按下事件
     */
    function handleMousedown(event: MouseEvent): void {
      if (event.button !== 0)
        return
      event.preventDefault()
      if (pressed)
        return

      pressed = true
      startX = getMouseX(event)
      resizeTarget = event.currentTarget as HTMLElement
      on('mousemove', window, handleMousemove)
      on('mouseup', window, handleMouseup)
    }

    /**
     * 更新宽度胶囊的位置：胶囊锚定竖线，与竖线保持 8px 间隙，不越过竖线。
     *
     * - 默认在竖线右侧（8px）；右边缘撞容器右边界时翻到竖线左侧（8px）。
     * - 翻到左侧后，左边缘撞容器左边界时再翻回右侧。
     * - 用 clamp 兜底：当竖线位置已在容器之外时，胶囊停在容器边缘，不再跟随。
     *
     * @param mouseY - 当前鼠标相对视口的纵向坐标
     */
    function updateLabelPosition(mouseY: number): void {
      const lineX = indicatorLeftRef.value
      const labelWidth = labelWidthRef.value
      const labelHeight = labelHeightRef.value
      // 表格可视边界（预留边缘提前量），胶囊背景块绝不越过这两个边界
      const leftBoundary = wrapperLeftRef.value + EDGE_MARGIN
      const rightBoundary = wrapperRightRef.value - EDGE_MARGIN

      const rightSlot = rightBoundary - lineX
      const leftSlot = lineX - leftBoundary
      // 竖线右侧能完整放下（gap + 胶囊）且不越过右边界则放右侧
      const fitsRight = rightSlot >= LABEL_GAP + labelWidth
      // 竖线左侧能完整放下且不越过左边界则放左侧
      const fitsLeft = leftSlot >= LABEL_GAP + labelWidth

      // 只有一侧能完整放下时翻转到那一侧，两侧都放不下时保持当前方向。
      if (fitsRight && !fitsLeft)
        labelFlippedRef.value = false
      else if (!fitsRight && fitsLeft)
        labelFlippedRef.value = true

      // 先按固定 gap 计算理想位置，再 clamp 到边界内。
      // clamp 只在「gap 位置本身越界」时抬回，此时是物理放不下的兜底，
      // 但胶囊始终不会越过表格边界（提前量已含在边界里）。
      const idealLeft = labelFlippedRef.value
        ? lineX - LABEL_GAP - labelWidth
        : lineX + LABEL_GAP
      labelLeftRef.value = Math.min(
        Math.max(idealLeft, leftBoundary),
        rightBoundary - labelWidth
      )
      labelTopRef.value = Math.min(
        Math.max(wrapperTopRef.value, mouseY + LABEL_GAP),
        Math.max(wrapperTopRef.value, wrapperBottomRef.value - labelHeight)
      )
    }

    /**
     * 实测胶囊宽高并写入响应式 ref，随后用最新宽度重新定位。
     * 文字宽度随时变化，需实时刷新而不是缓存一次。
     */
    function measureLabelSize(): void {
      const el = labelElRef.value
      if (!el)
        return
      labelWidthRef.value = el.offsetWidth
      labelHeightRef.value = el.offsetHeight
      updateLabelPosition(lastMouseY)
    }

    /** 监听胶囊尺寸变化，文字宽度变化时立即重算翻转与位置。 */
    function observeLabelSize(): void {
      labelResizeObserver?.disconnect()
      const el = labelElRef.value
      if (!el || typeof ResizeObserver === 'undefined')
        return
      labelResizeObserver = new ResizeObserver(() => measureLabelSize())
      labelResizeObserver.observe(el)
    }

    /**
     * 执行一帧内的拖拽计算：更新列宽预览、竖线与胶囊位置。
     * 由 rAF 调度，一帧最多跑一次。
     */
    function processDrag(): void {
      dragFrameId = null
      const displacementX = pendingMouseX - startX
      if (!activeRef.value) {
        if (
          Math.abs(displacementX) < RESIZE_DRAG_THRESHOLD
          || resizeTarget === null
        ) {
          return
        }
        const initialPreview = props.onResizeStart?.()
        if (!initialPreview) {
          resetResizeState()
          return
        }
        previewWidthRef.value = initialPreview.width
        syncIndicatorBounds(resizeTarget)
        activeRef.value = true
        // 胶囊渲染后实测宽高并开始实时监听（文字宽度会随数值变化），
        // 之后立即用最新宽度定位一次。
        void nextTick(() => {
          measureLabelSize()
          observeLabelSize()
        })
      }

      const preview = props.onResize?.(displacementX)
      if (!preview)
        return
      previewWidthRef.value = preview.width
      indicatorLeftRef.value = startBoundaryX + preview.displacementX
      updateLabelPosition(pendingMouseY)
    }

    /**
     * 拖拽中高频 mousemove：只记录最新位置，用 rAF 合并到一帧一次。
     *
     * @param event - 全局鼠标移动事件
     */
    function handleMousemove(event: MouseEvent): void {
      event.preventDefault()
      pendingMouseX = getMouseX(event)
      pendingMouseY = event.clientY
      lastMouseY = pendingMouseY
      if (dragFrameId === null) {
        dragFrameId = requestAnimationFrame(processDrag)
      }
    }

    /**
     * 结束拖拽并提交最终列宽。
     *
     * @param event - 全局鼠标松开事件
     */
    function handleMouseup(event: MouseEvent): void {
      const displacementX = getMouseX(event) - startX
      const shouldCommit = activeRef.value
      resetResizeState()
      if (shouldCommit)
        props.onResizeEnd?.(displacementX)
    }

    const indicatorStyleRef = computed<CSSProperties>(() => ({
      backgroundColor: mergedThemeRef.value.self.thIconColorActive,
      height: `${indicatorHeightRef.value}px`,
      left: `${indicatorLeftRef.value}px`,
      top: `${indicatorTopRef.value}px`
    }))
    const labelStyleRef = computed<CSSProperties>(() => ({
      backgroundColor: mergedThemeRef.value.self.thIconColorActive,
      color: '#fff',
      fontSize: '13px',
      left: `${labelLeftRef.value}px`,
      top: `${labelTopRef.value}px`
    }))

    onBeforeUnmount(resetResizeState)
    return {
      mergedClsPrefix: mergedClsPrefixRef,
      active: activeRef,
      previewWidth: previewWidthRef,
      indicatorStyle: indicatorStyleRef,
      labelStyle: labelStyleRef,
      labelElRef,
      handleMousedown
    }
  },
  render() {
    const { mergedClsPrefix } = this
    return (
      <>
        <span
          data-data-table-resizable
          class={[
            `${mergedClsPrefix}-data-table-resize-button`,
            this.active
            && `${mergedClsPrefix}-data-table-resize-button--active`
          ]}
          onMousedown={this.handleMousedown}
        />
        {this.active ? (
          <Teleport to="body">
            <span
              aria-hidden="true"
              class={`${mergedClsPrefix}-data-table-resize-indicator`}
              style={this.indicatorStyle}
            >
              <span
                ref="labelElRef"
                class={`${mergedClsPrefix}-data-table-resize-indicator__label`}
                style={this.labelStyle}
              >
                宽:
                <span style={{ margin: '0 2px' }}>{Math.round(this.previewWidth)}</span>
                像素
              </span>
            </span>
          </Teleport>
        ) : null}
      </>
    )
  }
})
