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
  let memoMouseX: number = 0
  let memoMouseY: number = 0
  // 拖拽开始时快照的尺寸，避免 mousemove hot path 反复读 ref/computed。
  // 拖拽本身不改变尺寸，快照在 mouseup 后失效即可。
  let memoXContainerWidth: number = 0
  let memoXContentWidth: number = 0
  let memoXBarSize: number = 0
  let memoYContainerHeight: number = 0
  let memoYContentHeight: number = 0
  let memoYBarSize: number = 0

  function isMouseUpAway(e: MouseEvent): boolean {
    return !wrapperRef.value?.contains(
      getPreciseEventTarget(e) as Node | null
    )
  }
  function handleXScrollMouseDown(e: MouseEvent): void {
    e.preventDefault()
    e.stopPropagation()
    xBarPressed = true
    on('mousemove', window, handleXScrollMouseMove, true)
    on('mouseup', window, handleXScrollMouseUp, true)
    memoXLeft = containerScrollLeftRef.value
    memoMouseX = e.clientX
    memoXContainerWidth = containerWidthRef.value ?? 0
    memoXContentWidth = contentWidthRef.value ?? 0
    memoXBarSize = xBarSizeRef.value
  }
  function handleXScrollMouseMove(e: MouseEvent): void {
    if (!xBarPressed)
      return
    const dX = e.clientX - memoMouseX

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
  function handleXScrollMouseUp(e: MouseEvent): void {
    e.preventDefault()
    e.stopPropagation()
    off('mousemove', window, handleXScrollMouseMove, true)
    off('mouseup', window, handleXScrollMouseUp, true)
    xBarPressed = false
    afterDragSync()
    if (isMouseUpAway(e)) {
      afterDragMouseUpAway()
    }
  }
  function handleYScrollMouseDown(e: MouseEvent): void {
    e.preventDefault()
    e.stopPropagation()
    yBarPressed = true
    on('mousemove', window, handleYScrollMouseMove, true)
    on('mouseup', window, handleYScrollMouseUp, true)
    memoYTop = containerScrollTopRef.value
    memoMouseY = e.clientY
    memoYContainerHeight = containerHeightRef.value ?? 0
    memoYContentHeight = contentHeightRef.value ?? 0
    memoYBarSize = yBarSizeRef.value
  }
  function handleYScrollMouseMove(e: MouseEvent): void {
    if (!yBarPressed)
      return
    const dY = e.clientY - memoMouseY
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
  function handleYScrollMouseUp(e: MouseEvent): void {
    e.preventDefault()
    e.stopPropagation()
    off('mousemove', window, handleYScrollMouseMove, true)
    off('mouseup', window, handleYScrollMouseUp, true)
    yBarPressed = false
    afterDragSync()
    if (isMouseUpAway(e)) {
      afterDragMouseUpAway()
    }
  }
  function disposeDragListeners(): void {
    off('mousemove', window, handleXScrollMouseMove, true)
    off('mouseup', window, handleXScrollMouseUp, true)
    off('mousemove', window, handleYScrollMouseMove, true)
    off('mouseup', window, handleYScrollMouseUp, true)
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
