import type { Ref } from 'vue'
import { off, on } from 'evtd'
import { getPreciseEventTarget } from 'seemly'

/** 滚动条轨道拖拽所需的依赖。 */
export interface RailDragContext {
  wrapperRef: Ref<HTMLElement | null>
  mergedContainerRef: Ref<HTMLElement | null | undefined>
  containerScrollLeftRef: Ref<number>
  containerScrollTopRef: Ref<number>
  containerWidthRef: Ref<number | null>
  containerHeightRef: Ref<number | null>
  contentWidthRef: Ref<number | null>
  contentHeightRef: Ref<number | null>
  xBarSizeRef: Ref<number>
  yBarSizeRef: Ref<number>
  getInternalOnUpdateScrollLeft: () => ((scrollLeft: number) => void) | undefined
  afterDragSync: () => void
  afterDragMouseUpAway: () => void
}

/** 创建横向/纵向轨道拖拽处理器，逻辑与原组件内实现一一对应。 */
export function createRailDrag(context: RailDragContext) {
  const {
    wrapperRef,
    mergedContainerRef,
    containerScrollLeftRef,
    containerScrollTopRef,
    containerWidthRef,
    containerHeightRef,
    contentWidthRef,
    contentHeightRef,
    xBarSizeRef,
    yBarSizeRef,
    getInternalOnUpdateScrollLeft,
    afterDragSync,
    afterDragMouseUpAway
  } = context

  let xBarPressed = false
  let yBarPressed = false
  let memoYTop: number = 0
  let memoXLeft: number = 0
  let memoPointerX: number = 0
  let memoPointerY: number = 0
  let activePointerId: number | null = null
  // 拖拽开始时快照的尺寸，避免 mousemove hot path 反复读 ref/computed。
  // 拖拽本身不改变尺寸，快照在 mouseup 后失效即可。
  let memoXContainerWidth: number = 0
  let memoXContentWidth: number = 0
  let memoXBarSize: number = 0
  let memoYContainerHeight: number = 0
  let memoYContentHeight: number = 0
  let memoYBarSize: number = 0

  function isPointerUpAway(e: Event): boolean {
    return !wrapperRef.value?.contains(
      getPreciseEventTarget(e) as Node | null
    )
  }
  function handleXScrollMouseDown(e: PointerEvent): void {
    e.preventDefault()
    e.stopPropagation()
    xBarPressed = true
    activePointerId = e.pointerId
    ;(e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId)
    on('pointermove', window, handleXScrollMouseMove, true)
    on('pointerup', window, handleXScrollMouseUp, true)
    on('pointercancel', window, handleXScrollMouseUp, true)
    memoXLeft = containerScrollLeftRef.value
    memoPointerX = e.clientX
    memoXContainerWidth = containerWidthRef.value ?? 0
    memoXContentWidth = contentWidthRef.value ?? 0
    memoXBarSize = xBarSizeRef.value
  }
  function handleXScrollMouseMove(e: PointerEvent): void {
    if (!xBarPressed || e.pointerId !== activePointerId)
      return
    const dX = e.clientX - memoPointerX

    const dScrollLeft
      = (dX * (memoXContentWidth - memoXContainerWidth))
        / (memoXContainerWidth - memoXBarSize)
    const toScrollLeftUpperBound = memoXContentWidth - memoXContainerWidth
    let toScrollLeft = memoXLeft + dScrollLeft
    toScrollLeft = Math.min(toScrollLeftUpperBound, toScrollLeft)
    toScrollLeft = Math.max(toScrollLeft, 0)
    const { value: container } = mergedContainerRef
    if (container) {
      container.scrollLeft = toScrollLeft
      const internalOnUpdateScrollLeft = getInternalOnUpdateScrollLeft()
      if (internalOnUpdateScrollLeft)
        internalOnUpdateScrollLeft(toScrollLeft)
    }
  }
  function handleXScrollMouseUp(e: PointerEvent): void {
    e.preventDefault()
    e.stopPropagation()
    off('pointermove', window, handleXScrollMouseMove, true)
    off('pointerup', window, handleXScrollMouseUp, true)
    off('pointercancel', window, handleXScrollMouseUp, true)
    xBarPressed = false
    activePointerId = null
    afterDragSync()
    if (isPointerUpAway(e)) {
      afterDragMouseUpAway()
    }
  }
  function handleYScrollMouseDown(e: PointerEvent): void {
    e.preventDefault()
    e.stopPropagation()
    yBarPressed = true
    activePointerId = e.pointerId
    ;(e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId)
    on('pointermove', window, handleYScrollMouseMove, true)
    on('pointerup', window, handleYScrollMouseUp, true)
    on('pointercancel', window, handleYScrollMouseUp, true)
    memoYTop = containerScrollTopRef.value
    memoPointerY = e.clientY
    memoYContainerHeight = containerHeightRef.value ?? 0
    memoYContentHeight = contentHeightRef.value ?? 0
    memoYBarSize = yBarSizeRef.value
  }
  function handleYScrollMouseMove(e: PointerEvent): void {
    if (!yBarPressed || e.pointerId !== activePointerId)
      return
    const dY = e.clientY - memoPointerY
    const dScrollTop
      = (dY * (memoYContentHeight - memoYContainerHeight))
        / (memoYContainerHeight - memoYBarSize)
    const toScrollTopUpperBound = memoYContentHeight - memoYContainerHeight
    let toScrollTop = memoYTop + dScrollTop
    toScrollTop = Math.min(toScrollTopUpperBound, toScrollTop)
    toScrollTop = Math.max(toScrollTop, 0)
    const { value: container } = mergedContainerRef
    if (container) {
      container.scrollTop = toScrollTop
    }
  }
  function handleYScrollMouseUp(e: PointerEvent): void {
    e.preventDefault()
    e.stopPropagation()
    off('pointermove', window, handleYScrollMouseMove, true)
    off('pointerup', window, handleYScrollMouseUp, true)
    off('pointercancel', window, handleYScrollMouseUp, true)
    yBarPressed = false
    activePointerId = null
    afterDragSync()
    if (isPointerUpAway(e)) {
      afterDragMouseUpAway()
    }
  }
  function disposeDragListeners(): void {
    off('pointermove', window, handleXScrollMouseMove, true)
    off('pointerup', window, handleXScrollMouseUp, true)
    off('pointercancel', window, handleXScrollMouseUp, true)
    off('pointermove', window, handleYScrollMouseMove, true)
    off('pointerup', window, handleYScrollMouseUp, true)
    off('pointercancel', window, handleYScrollMouseUp, true)
  }

  return {
    handleXScrollMouseDown,
    handleXScrollMouseMove,
    handleXScrollMouseUp,
    handleYScrollMouseDown,
    handleYScrollMouseMove,
    handleYScrollMouseUp,
    disposeDragListeners
  }
}
