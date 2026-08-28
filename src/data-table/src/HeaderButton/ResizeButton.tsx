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
    let labelWidth = 0
    let labelHeight = 0
    let startX = 0
    let startBoundaryX = 0
    let pressed = false
    let resizeTarget: HTMLElement | null = null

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
      const gap = 8
      const lineX = indicatorLeftRef.value
      if (!labelFlippedRef.value) {
        // 在竖线右侧，撞右边界则翻到左侧
        if (lineX + gap + labelWidth > wrapperRightRef.value)
          labelFlippedRef.value = true
      }
      else {
        // 在竖线左侧，撞左边界则翻回右侧
        if (lineX - gap - labelWidth < wrapperLeftRef.value)
          labelFlippedRef.value = false
      }
      const rawLeft = labelFlippedRef.value
        ? lineX - gap - labelWidth
        : lineX + gap
      // 无论鼠标是否超出容器，胶囊都 clamp 在容器横向边界内，及时停下来
      labelLeftRef.value = Math.min(
        Math.max(rawLeft, wrapperLeftRef.value),
        wrapperRightRef.value - labelWidth
      )
      labelTopRef.value = Math.min(
        Math.max(wrapperTopRef.value, mouseY + gap),
        Math.max(wrapperTopRef.value, wrapperBottomRef.value - labelHeight)
      )
    }

    /**
     * 更新受列宽限制约束的拖拽预览。
     *
     * @param event - 全局鼠标移动事件
     */
    function handleMousemove(event: MouseEvent): void {
      event.preventDefault()
      const mouseX = getMouseX(event)
      const mouseY = event.clientY
      const displacementX = mouseX - startX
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
        // 胶囊首次渲染后实测其宽高，用于 clamp 边界判断
        void nextTick(() => {
          labelWidth = labelElRef.value?.offsetWidth ?? 0
          labelHeight = labelElRef.value?.offsetHeight ?? 0
          updateLabelPosition(mouseY)
        })
      }

      const preview = props.onResize?.(displacementX)
      if (!preview)
        return
      previewWidthRef.value = preview.width
      indicatorLeftRef.value = startBoundaryX + preview.displacementX
      updateLabelPosition(mouseY)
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
