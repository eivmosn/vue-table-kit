import type { CSSProperties, PropType, VNode } from 'vue'
import type {
  ExtractPublicPropTypes
} from '../../../_utils'
import type { ScrollbarTheme } from '../styles'
import { off, on } from 'evtd'
import { depx, getPadding, getPreciseEventTarget, pxfy } from 'seemly'
import { useIsIos } from 'vooks'
import {
  computed,
  defineComponent,
  Fragment,
  h,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  ref,
  Transition,
  watchEffect
} from 'vue'
import { useTheme } from '../../../_mixins'
import { useReactivated, Wrapper } from '../../../_utils'
import { namespace } from '../../../_utils/cssr'
import { ResizeObserver } from '../../resize-observer'
import { scrollbarLight } from '../styles'
import style from './styles/index.cssr'

interface MergedScrollOptions {
  left?: number
  top?: number
  el?: HTMLElement
  position?: 'top' | 'bottom'
  behavior?: ScrollBehavior
  debounce?: boolean
  index?: number
  elSize?: number
}

export interface ScrollTo {
  (x: number, y: number): void
  (options: {
    left?: number
    top?: number
    behavior?: ScrollBehavior
    debounce?: boolean
  }): void
  (options: {
    el: HTMLElement
    behavior?: ScrollBehavior
    debounce?: boolean
  }): void
  (options: {
    index: number
    elSize: number
    behavior?: ScrollBehavior
    debounce?: boolean
  }): void
  (options: {
    position: 'top' | 'bottom'
    behavior?: ScrollBehavior
    debounce?: boolean
  }): void
}

export interface ScrollBy {
  (x: number, y: number): void
  (options: { left?: number, top?: number, behavior?: ScrollBehavior }): void
}

interface ScrollbarInstMethods {
  syncUnifiedContainer: () => void
  syncScrollState: () => void
  scrollTo: ScrollTo
  scrollBy: ScrollBy
  sync: () => void
  handleMouseEnterWrapper: () => void
  handleMouseLeaveWrapper: () => void
}

export interface ScrollbarInst extends ScrollbarInstMethods {
  $el: HTMLElement
  containerRef: HTMLElement | null
  contentRef: HTMLElement | null
  containerScrollTop: number
}

const scrollbarProps = {
  theme: Object as PropType<ScrollbarTheme>,
  duration: {
    type: Number,
    default: 0
  },
  scrollable: {
    type: Boolean,
    default: true
  },
  xScrollable: Boolean,
  trigger: {
    type: String as PropType<'none' | 'hover'>,
    default: 'hover'
  },
  useUnifiedContainer: Boolean,
  triggerDisplayManually: Boolean,
  // If container is set, resize observer won't not attached
  container: Function as PropType<() => HTMLElement | null | undefined>,
  content: Function as PropType<() => HTMLElement | null | undefined>,
  containerClass: String,
  containerStyle: [String, Object] as PropType<string | CSSProperties>,
  contentClass: [String, Array] as PropType<string | Array<string | undefined>>,
  contentStyle: [String, Object] as PropType<string | CSSProperties>,
  horizontalRailStyle: [String, Object] as PropType<string | CSSProperties>,
  verticalRailStyle: [String, Object] as PropType<string | CSSProperties>,
  onScroll: Function as PropType<(e: Event) => void>,
  onWheel: Function as PropType<(e: WheelEvent) => void>,
  onResize: Function as PropType<(e: ResizeObserverEntry) => void>,
  internalOnUpdateScrollLeft: Function as PropType<
    (scrollLeft: number) => void
  >,
  internalHoistYRail: Boolean,
  internalExposeWidthCssVar: Boolean,
  yPlacement: {
    type: String as PropType<'left' | 'right'>,
    default: 'right'
  },
  xPlacement: {
    type: String as PropType<'top' | 'bottom'>,
    default: 'bottom'
  }
} as const

export type ScrollbarProps = ExtractPublicPropTypes<typeof scrollbarProps>
const Scrollbar = defineComponent({
  name: 'Scrollbar',
  props: scrollbarProps,
  inheritAttrs: false,
  setup(props) {
    const mergedClsPrefixRef = computed(() => namespace)

    // dom ref
    const wrapperRef = ref<HTMLElement | null>(null)
    const containerRef = ref<HTMLElement | null>(null)
    const contentRef = ref<HTMLElement | null>(null)
    const yRailRef = ref<HTMLElement | null>(null)
    const xRailRef = ref<HTMLElement | null>(null)

    // data ref
    const contentHeightRef = ref<number | null>(null)
    const contentWidthRef = ref<number | null>(null)
    const containerHeightRef = ref<number | null>(null)
    const containerWidthRef = ref<number | null>(null)
    const yRailSizeRef = ref<number | null>(null)
    const xRailSizeRef = ref<number | null>(null)
    const containerScrollTopRef = ref(0)
    const containerScrollLeftRef = ref(0)
    const isShowXBarRef = ref(false)
    const isShowYBarRef = ref(false)

    let yBarPressed = false
    let xBarPressed = false
    let xBarVanishTimerId: number | undefined
    let yBarVanishTimerId: number | undefined
    let resizeSyncFrameId: number | undefined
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
    const isIos = useIsIos()

    const themeRef = useTheme(
      '-scrollbar',
      style,
      scrollbarLight,
      props
    )

    const yBarSizeRef = computed(() => {
      const { value: containerHeight } = containerHeightRef
      const { value: contentHeight } = contentHeightRef
      const { value: yRailSize } = yRailSizeRef
      if (
        containerHeight === null
        || contentHeight === null
        || yRailSize === null
      ) {
        return 0
      }
      else {
        return Math.min(
          containerHeight,
          (yRailSize * containerHeight) / contentHeight
          + depx(themeRef.value.self.width) * 1.5
        )
      }
    })
    const yBarSizePxRef = computed(() => {
      return `${yBarSizeRef.value}px`
    })
    const xBarSizeRef = computed(() => {
      const { value: containerWidth } = containerWidthRef
      const { value: contentWidth } = contentWidthRef
      const { value: xRailSize } = xRailSizeRef
      if (
        containerWidth === null
        || contentWidth === null
        || xRailSize === null
      ) {
        return 0
      }
      else {
        return (
          (xRailSize * containerWidth) / contentWidth
          + depx(themeRef.value.self.height) * 1.5
        )
      }
    })
    const xBarSizePxRef = computed(() => {
      return `${xBarSizeRef.value}px`
    })
    const yBarTopRef = computed(() => {
      const { value: containerHeight } = containerHeightRef
      const { value: containerScrollTop } = containerScrollTopRef
      const { value: contentHeight } = contentHeightRef
      const { value: yRailSize } = yRailSizeRef
      if (
        containerHeight === null
        || contentHeight === null
        || yRailSize === null
      ) {
        return 0
      }
      else {
        const heightDiff = contentHeight - containerHeight
        if (!heightDiff)
          return 0
        return (
          (containerScrollTop / heightDiff) * (yRailSize - yBarSizeRef.value)
        )
      }
    })
    const yBarTopPxRef = computed(() => {
      return `${yBarTopRef.value}px`
    })
    const xBarLeftRef = computed(() => {
      const { value: containerWidth } = containerWidthRef
      const { value: containerScrollLeft } = containerScrollLeftRef
      const { value: contentWidth } = contentWidthRef
      const { value: xRailSize } = xRailSizeRef
      if (
        containerWidth === null
        || contentWidth === null
        || xRailSize === null
      ) {
        return 0
      }
      else {
        const widthDiff = contentWidth - containerWidth
        if (!widthDiff)
          return 0
        return (
          (containerScrollLeft / widthDiff) * (xRailSize - xBarSizeRef.value)
        )
      }
    })
    const xBarLeftPxRef = computed(() => {
      return `${xBarLeftRef.value}px`
    })
    const needYBarRef = computed(() => {
      const { value: containerHeight } = containerHeightRef
      const { value: contentHeight } = contentHeightRef
      return (
        containerHeight !== null
        && contentHeight !== null
        && contentHeight > containerHeight
      )
    })
    const needXBarRef = computed(() => {
      const { value: containerWidth } = containerWidthRef
      const { value: contentWidth } = contentWidthRef
      return (
        containerWidth !== null
        && contentWidth !== null
        && contentWidth > containerWidth
      )
    })
    const mergedShowXBarRef = computed(() => {
      const { trigger } = props
      return trigger === 'none' || isShowXBarRef.value
    })
    const mergedShowYBarRef = computed(() => {
      const { trigger } = props
      return trigger === 'none' || isShowYBarRef.value
    })
    const mergedContainerRef = computed(() => {
      const { container } = props
      if (container)
        return container()
      return containerRef.value
    })
    const mergedContentRef = computed(() => {
      const { content } = props
      if (content)
        return content()
      return contentRef.value
    })

    const scrollTo: ScrollTo = (
      options: MergedScrollOptions | number,
      y?: number
    ): void => {
      if (!props.scrollable)
        return
      if (typeof options === 'number') {
        scrollToPosition(options, y ?? 0, 0, false, 'auto')
        return
      }
      const {
        left,
        top,
        index,
        elSize,
        position,
        behavior,
        el,
        debounce = true
      } = options
      if (left !== undefined || top !== undefined) {
        scrollToPosition(left ?? 0, top ?? 0, 0, false, behavior)
      }
      if (el !== undefined) {
        scrollToPosition(0, el.offsetTop, el.offsetHeight, debounce, behavior)
      }
      else if (index !== undefined && elSize !== undefined) {
        scrollToPosition(0, index * elSize, elSize, debounce, behavior)
      }
      else if (position === 'bottom') {
        scrollToPosition(0, Number.MAX_SAFE_INTEGER, 0, false, behavior)
      }
      else if (position === 'top') {
        scrollToPosition(0, 0, 0, false, behavior)
      }
    }

    const activateState = useReactivated(() => {
      // Only restore for builtin container & content
      if (!props.container) {
        // remount
        scrollTo({
          top: containerScrollTopRef.value,
          left: containerScrollLeftRef.value
        })
      }
    })

    // methods
    const handleContentResize = (): void => {
      if (activateState.isDeactivated)
        return
      sync()
    }
    const syncAfterContainerResize = (): void => {
      // ResizeObserver fires after layout is stable, right before paint; the
      // single requestAnimationFrame sync is sufficient. Avoid the redundant
      // immediate sync() that re-reads all offset values twice per frame.
      if (resizeSyncFrameId !== undefined) {
        window.cancelAnimationFrame(resizeSyncFrameId)
      }
      resizeSyncFrameId = window.requestAnimationFrame(() => {
        resizeSyncFrameId = undefined
        sync()
      })
    }
    const handleContainerResize = (e: ResizeObserverEntry): void => {
      if (activateState.isDeactivated)
        return
      const { onResize } = props
      if (onResize)
        onResize(e)
      syncAfterContainerResize()
    }
    const handleWindowResize = (): void => {
      if (!activateState.isDeactivated)
        syncAfterContainerResize()
    }
    const scrollBy: ScrollBy = (
      options: ScrollOptions | number,
      y?: number
    ): void => {
      if (!props.scrollable)
        return
      const { value: container } = mergedContainerRef
      if (!container)
        return
      if (typeof options === 'object') {
        container.scrollBy(options)
      }
      else {
        container.scrollBy(options, y || 0)
      }
    }
    function scrollToPosition(
      left: number,
      top: number,
      elSize: number,
      debounce: boolean,
      behavior?: ScrollBehavior
    ): void {
      const { value: container } = mergedContainerRef
      if (!container)
        return
      if (debounce) {
        const { scrollTop, offsetHeight } = container
        if (top > scrollTop) {
          if (top + elSize <= scrollTop + offsetHeight) {
            // do nothing
          }
          else {
            container.scrollTo({
              left,
              top: top + elSize - offsetHeight,
              behavior
            })
          }
          return
        }
      }
      container.scrollTo({
        left,
        top,
        behavior
      })
    }
    function handleMouseEnterWrapper(): void {
      showXBar()
      showYBar()
      sync()
    }
    function handleMouseLeaveWrapper(): void {
      hideBar()
    }
    function hideBar(): void {
      hideYBar()
      hideXBar()
    }
    function hideYBar(): void {
      if (yBarVanishTimerId !== undefined) {
        window.clearTimeout(yBarVanishTimerId)
      }
      yBarVanishTimerId = window.setTimeout(() => {
        isShowYBarRef.value = false
      }, props.duration)
    }
    function hideXBar(): void {
      if (xBarVanishTimerId !== undefined) {
        window.clearTimeout(xBarVanishTimerId)
      }
      xBarVanishTimerId = window.setTimeout(() => {
        isShowXBarRef.value = false
      }, props.duration)
    }
    function showXBar(): void {
      if (xBarVanishTimerId !== undefined) {
        window.clearTimeout(xBarVanishTimerId)
      }
      isShowXBarRef.value = true
    }
    function showYBar(): void {
      if (yBarVanishTimerId !== undefined) {
        window.clearTimeout(yBarVanishTimerId)
      }
      isShowYBarRef.value = true
    }
    function handleScroll(e: Event): void {
      const { onScroll } = props
      if (onScroll)
        onScroll(e)
      syncScrollState()
    }
    function syncScrollState(): void {
      // only collect scroll state, do not trigger any dom event
      const { value: container } = mergedContainerRef
      if (container) {
        // Short-circuit identical values to avoid triggering dependent
        // computeds (yBarTopRef / xBarLeftRef / their px variants) and the
        // subsequent rail re-render on every scroll event, which fires far
        // more often than the scroll position actually changes (trackpads,
        // inertial scrolling, fractional sub-pixel deltas).
        const scrollTop = container.scrollTop
        if (scrollTop !== containerScrollTopRef.value)
          containerScrollTopRef.value = scrollTop
        const scrollLeft = container.scrollLeft
        if (scrollLeft !== containerScrollLeftRef.value)
          containerScrollLeftRef.value = scrollLeft
      }
    }
    function syncPositionState(): void {
      // only collect position state, do not trigger any dom event
      // Don't use getClientBoundingRect because element may be scale transformed
      // Read all offset* first, then write all refs, to avoid interleaved
      // read-write layout thrashing across the six forced reflows.
      const { value: content } = mergedContentRef
      const { value: container } = mergedContainerRef
      const { value: xRailEl } = xRailRef
      const { value: yRailEl } = yRailRef
      const contentHeight = content ? content.offsetHeight : null
      const contentWidth = content ? content.offsetWidth : null
      const containerHeight = container ? container.offsetHeight : null
      const containerWidth = container ? container.offsetWidth : null
      const xRailSize = xRailEl ? xRailEl.offsetWidth : null
      const yRailSize = yRailEl ? yRailEl.offsetHeight : null
      contentHeightRef.value = contentHeight
      contentWidthRef.value = contentWidth
      containerHeightRef.value = containerHeight
      containerWidthRef.value = containerWidth
      xRailSizeRef.value = xRailSize
      yRailSizeRef.value = yRailSize
    }
    /**
     * Sometimes there's only one element that we can scroll,
     * For example for textarea, there won't be a content element.
     */
    function syncUnifiedContainer(): void {
      const { value: container } = mergedContainerRef
      const { value: xRailEl } = xRailRef
      const { value: yRailEl } = yRailRef
      // Read everything first to avoid interleaved read-write reflows.
      const scrollTop = container?.scrollTop ?? null
      const scrollLeft = container?.scrollLeft ?? null
      const containerHeight = container ? container.offsetHeight : null
      const containerWidth = container ? container.offsetWidth : null
      const contentHeight = container ? container.scrollHeight : null
      const contentWidth = container ? container.scrollWidth : null
      const xRailSize = xRailEl ? xRailEl.offsetWidth : null
      const yRailSize = yRailEl ? yRailEl.offsetHeight : null
      if (container) {
        containerScrollTopRef.value = scrollTop as number
        containerScrollLeftRef.value = scrollLeft as number
        containerHeightRef.value = containerHeight
        containerWidthRef.value = containerWidth
        contentHeightRef.value = contentHeight
        contentWidthRef.value = contentWidth
      }
      xRailSizeRef.value = xRailSize
      yRailSizeRef.value = yRailSize
    }
    function sync(): void {
      if (!props.scrollable)
        return
      if (props.useUnifiedContainer) {
        syncUnifiedContainer()
      }
      else {
        syncPositionState()
        syncScrollState()
      }
    }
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
        const { internalOnUpdateScrollLeft } = props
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
      sync()
      if (isMouseUpAway(e)) {
        hideBar()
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
      sync()
      if (isMouseUpAway(e)) {
        hideBar()
      }
    }
    watchEffect(() => {
      const { value: needXBar } = needXBarRef
      const { value: needYBar } = needYBarRef
      const { value: mergedClsPrefix } = mergedClsPrefixRef
      const { value: xRailEl } = xRailRef
      const { value: yRailEl } = yRailRef
      if (xRailEl) {
        if (!needXBar) {
          xRailEl.classList.add(`${mergedClsPrefix}-scrollbar-rail--disabled`)
        }
        else {
          xRailEl.classList.remove(
            `${mergedClsPrefix}-scrollbar-rail--disabled`
          )
        }
      }
      if (yRailEl) {
        if (!needYBar) {
          yRailEl.classList.add(`${mergedClsPrefix}-scrollbar-rail--disabled`)
        }
        else {
          yRailEl.classList.remove(
            `${mergedClsPrefix}-scrollbar-rail--disabled`
          )
        }
      }
    })
    onMounted(() => {
      // if container exist, it always can't be resolved when scrollbar is mounted
      // for example:
      // - component
      //   - scrollbar
      //     - inner
      // if you pass inner to scrollbar, you may use a ref inside component
      // however, when scrollbar is mounted, ref is not ready at component
      // you need to init by yourself
      if (props.container)
        return
      sync()
      window.addEventListener('resize', handleWindowResize)
    })
    onBeforeUnmount(() => {
      window.removeEventListener('resize', handleWindowResize)
      if (xBarVanishTimerId !== undefined) {
        window.clearTimeout(xBarVanishTimerId)
      }
      if (yBarVanishTimerId !== undefined) {
        window.clearTimeout(yBarVanishTimerId)
      }
      if (resizeSyncFrameId !== undefined) {
        window.cancelAnimationFrame(resizeSyncFrameId)
      }
      off('mousemove', window, handleXScrollMouseMove, true)
      off('mouseup', window, handleXScrollMouseUp, true)
      off('mousemove', window, handleYScrollMouseMove, true)
      off('mouseup', window, handleYScrollMouseUp, true)
    })
    const cssVarsRef = computed(() => {
      const {

        self: {
          color,
          colorHover,
          height,
          width,
          borderRadius,
          railInsetHorizontalTop,
          railInsetHorizontalBottom,
          railInsetVerticalRight,
          railInsetVerticalLeft,
          railColor
        }
      } = themeRef.value

      const {
        top: railTopHorizontalTop,
        right: railRightHorizontalTop,
        bottom: railBottomHorizontalTop,
        left: railLeftHorizontalTop
      } = getPadding(railInsetHorizontalTop)

      const {
        top: railTopHorizontalBottom,
        right: railRightHorizontalBottom,
        bottom: railBottomHorizontalBottom,
        left: railLeftHorizontalBottom
      } = getPadding(railInsetHorizontalBottom)

      const {
        top: railTopVerticalRight,
        right: railRightVerticalRight,
        bottom: railBottomVerticalRight,
        left: railLeftVerticalRight
      } = getPadding(railInsetVerticalRight)

      const {
        top: railTopVerticalLeft,
        right: railRightVerticalLeft,
        bottom: railBottomVerticalLeft,
        left: railLeftVerticalLeft
      } = getPadding(railInsetVerticalLeft)

      return {
        '--i-scrollbar-bezier': 'cubic-bezier(.4, 0, .2, 1)',
        '--i-scrollbar-color': color,
        '--i-scrollbar-color-hover': colorHover,
        '--i-scrollbar-border-radius': borderRadius,
        '--i-scrollbar-width': width,
        '--i-scrollbar-height': height,
        '--i-scrollbar-rail-top-horizontal-top': railTopHorizontalTop,
        '--i-scrollbar-rail-right-horizontal-top': railRightHorizontalTop,
        '--i-scrollbar-rail-bottom-horizontal-top': railBottomHorizontalTop,
        '--i-scrollbar-rail-left-horizontal-top': railLeftHorizontalTop,
        '--i-scrollbar-rail-top-horizontal-bottom': railTopHorizontalBottom,
        '--i-scrollbar-rail-right-horizontal-bottom': railRightHorizontalBottom,
        '--i-scrollbar-rail-bottom-horizontal-bottom':
          railBottomHorizontalBottom,
        '--i-scrollbar-rail-left-horizontal-bottom': railLeftHorizontalBottom,
        '--i-scrollbar-rail-top-vertical-right': railTopVerticalRight,
        '--i-scrollbar-rail-right-vertical-right': railRightVerticalRight,
        '--i-scrollbar-rail-bottom-vertical-right': railBottomVerticalRight,
        '--i-scrollbar-rail-left-vertical-right': railLeftVerticalRight,
        '--i-scrollbar-rail-top-vertical-left': railTopVerticalLeft,
        '--i-scrollbar-rail-right-vertical-left': railRightVerticalLeft,
        '--i-scrollbar-rail-bottom-vertical-left': railBottomVerticalLeft,
        '--i-scrollbar-rail-left-vertical-left': railLeftVerticalLeft,
        '--i-scrollbar-rail-color': railColor
      }
    })
    const exposedMethods: ScrollbarInstMethods = {
      scrollTo,
      scrollBy,
      sync,
      syncScrollState,
      syncUnifiedContainer,
      handleMouseEnterWrapper,
      handleMouseLeaveWrapper
    }
    return {
      ...exposedMethods,
      mergedClsPrefix: mergedClsPrefixRef,
      containerScrollTop: containerScrollTopRef,
      wrapperRef,
      containerRef,
      contentRef,
      yRailRef,
      xRailRef,
      needYBar: needYBarRef,
      needXBar: needXBarRef,
      yBarSizePx: yBarSizePxRef,
      xBarSizePx: xBarSizePxRef,
      yBarTopPx: yBarTopPxRef,
      xBarLeftPx: xBarLeftPxRef,
      isShowXBar: mergedShowXBarRef,
      isShowYBar: mergedShowYBarRef,
      isIos,
      handleScroll,
      handleContentResize,
      handleContainerResize,
      handleYScrollMouseDown,
      handleXScrollMouseDown,
      containerWidth: containerWidthRef,
      cssVars: cssVarsRef
    }
  },
  render() {
    const {
      $slots,
      mergedClsPrefix,
      triggerDisplayManually,
      internalHoistYRail,
      yPlacement,
      xPlacement,
      xScrollable
    } = this
    if (!this.scrollable)
      return $slots.default?.()
    const triggerIsNone = this.trigger === 'none'
    const createYRail = (
      className: string | undefined,
      style: CSSProperties | undefined
    ): VNode => {
      return (
        <div
          ref="yRailRef"
          class={[
            `${mergedClsPrefix}-scrollbar-rail`,
            `${mergedClsPrefix}-scrollbar-rail--vertical`,
            `${mergedClsPrefix}-scrollbar-rail--vertical--${yPlacement}`,
            className
          ]}
          data-scrollbar-rail
          style={[style || '', this.verticalRailStyle as CSSProperties]}
          aria-hidden
        >
          {h(
            (triggerIsNone ? Wrapper : Transition) as any,
            triggerIsNone ? null : { name: 'fade-in-transition' },
            {
              default: () =>
                this.needYBar && this.isShowYBar && !this.isIos ? (
                  <div
                    class={`${mergedClsPrefix}-scrollbar-rail__scrollbar`}
                    style={{
                      height: this.yBarSizePx,
                      top: this.yBarTopPx
                    }}
                    onMousedown={this.handleYScrollMouseDown}
                  />
                ) : null
            }
          )}
        </div>
      )
    }
    const createChildren = (): VNode => {
      return h(
        'div',
        mergeProps(this.$attrs, {
          role: 'none',
          ref: 'wrapperRef',
          class: `${mergedClsPrefix}-scrollbar`,
          style: this.cssVars,
          onMouseenter: triggerDisplayManually
            ? undefined
            : this.handleMouseEnterWrapper,
          onMouseleave: triggerDisplayManually
            ? undefined
            : this.handleMouseLeaveWrapper
        }),
        [
          this.container ? (
            $slots.default?.()
          ) : (
            <div
              role="none"
              ref="containerRef"
              class={[
                `${mergedClsPrefix}-scrollbar-container`,
                this.containerClass
              ]}
              style={[
                this.containerStyle,
                this.internalExposeWidthCssVar
                  ? { '--i-scrollbar-current-width': pxfy(this.containerWidth) }
                  : undefined
              ]}
              onScroll={this.handleScroll}
              onWheel={this.onWheel}
            >
              <ResizeObserver onResize={this.handleContentResize}>
                {{
                  default: () => (
                    <div
                      ref="contentRef"
                      role="none"
                      style={
                        [
                          {
                            width: this.xScrollable ? 'fit-content' : null
                          },
                          this.contentStyle
                        ] as any
                      }
                      class={[
                        `${mergedClsPrefix}-scrollbar-content`,
                        this.contentClass
                      ]}
                    >
                      {$slots.default?.()}
                    </div>
                  )
                }}
              </ResizeObserver>
            </div>
          ),
          internalHoistYRail ? null : createYRail(undefined, undefined),
          xScrollable && (
            <div
              ref="xRailRef"
              class={[
                `${mergedClsPrefix}-scrollbar-rail`,
                `${mergedClsPrefix}-scrollbar-rail--horizontal`,
                `${mergedClsPrefix}-scrollbar-rail--horizontal--${xPlacement}`
              ]}
              style={this.horizontalRailStyle}
              data-scrollbar-rail
              aria-hidden
            >
              {h(
                (triggerIsNone ? Wrapper : Transition) as any,
                triggerIsNone ? null : { name: 'fade-in-transition' },
                {
                  default: () =>
                    this.needXBar && this.isShowXBar && !this.isIos ? (
                      <div
                        class={`${mergedClsPrefix}-scrollbar-rail__scrollbar`}
                        style={{
                          width: this.xBarSizePx,
                          left: this.xBarLeftPx
                        }}
                        onMousedown={this.handleXScrollMouseDown}
                      />
                    ) : null
                }
              )}
            </div>
          )
        ]
      )
    }
    const scrollbarNode = this.container ? (
      createChildren()
    ) : (
      <ResizeObserver onResize={this.handleContainerResize}>
        {{
          default: createChildren
        }}
      </ResizeObserver>
    )
    if (internalHoistYRail) {
      return (
        <Fragment>
          {scrollbarNode}
          {createYRail(undefined, this.cssVars)}
        </Fragment>
      )
    }
    else {
      return scrollbarNode
    }
  }
})

export default Scrollbar
