import type { CSSProperties, PropType } from 'vue'
import { off, on } from 'evtd'
import {
  computed,
  defineComponent,
  Fragment,
  h,
  inject,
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
     * 更新受列宽限制约束的拖拽预览。
     *
     * @param event - 全局鼠标移动事件
     */
    function handleMousemove(event: MouseEvent): void {
      event.preventDefault()
      const displacementX = getMouseX(event) - startX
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
      }

      const preview = props.onResize?.(displacementX)
      if (!preview)
        return
      previewWidthRef.value = preview.width
      indicatorLeftRef.value = startBoundaryX + preview.displacementX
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
      fontSize: '13px'
    }))

    onBeforeUnmount(resetResizeState)
    return {
      mergedClsPrefix: mergedClsPrefixRef,
      active: activeRef,
      previewWidth: previewWidthRef,
      indicatorStyle: indicatorStyleRef,
      labelStyle: labelStyleRef,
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
