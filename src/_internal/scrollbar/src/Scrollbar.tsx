import type { CSSProperties, VNode } from 'vue'
import type { ScrollbarInstMethods } from './interface'
import { pxfy } from 'seemly'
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
import { createBarState } from './bar-state'
import { createScrollbarCssVars } from './css-vars'
import { scrollbarProps } from './props'
import { createRailDrag } from './rail-drag'
import { createScrollbarApi } from './scroll-api'
import style from './styles/index.cssr'

export type { ScrollbarInst, ScrollBy, ScrollTo } from './interface'
export type { ScrollbarProps } from './props'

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

    let xBarVanishTimerId: number | undefined
    let yBarVanishTimerId: number | undefined
    let resizeSyncFrameId: number | undefined
    const isIos = useIsIos()

    const themeRef = useTheme(
      '-scrollbar',
      style,
      scrollbarLight,
      props
    )

    const {
      yBarSizeRef,
      yBarSizePxRef,
      xBarSizeRef,
      xBarSizePxRef,
      yBarTopPxRef,
      xBarLeftPxRef,
      needYBarRef,
      needXBarRef,
      mergedShowXBarRef,
      mergedShowYBarRef
    } = createBarState({
      containerHeightRef,
      contentHeightRef,
      yRailSizeRef,
      containerWidthRef,
      contentWidthRef,
      xRailSizeRef,
      containerScrollTopRef,
      containerScrollLeftRef,
      isShowXBarRef,
      isShowYBarRef,
      themeRef,
      getTrigger: () => props.trigger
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

    const {
      scrollTo,
      scrollBy,
      sync,
      syncScrollState,
      syncUnifiedContainer
    } = createScrollbarApi({
      getScrollable: () => props.scrollable,
      getUseUnifiedContainer: () => props.useUnifiedContainer,
      mergedContainerRef,
      mergedContentRef,
      xRailRef,
      yRailRef,
      contentHeightRef,
      contentWidthRef,
      containerHeightRef,
      containerWidthRef,
      xRailSizeRef,
      yRailSizeRef,
      containerScrollTopRef,
      containerScrollLeftRef
    })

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

    const {
      handleXScrollMouseDown,
      handleYScrollMouseDown,
      disposeDragListeners
    } = createRailDrag({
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
      getInternalOnUpdateScrollLeft: () => props.internalOnUpdateScrollLeft,
      afterDragSync: sync,
      afterDragMouseUpAway: hideBar
    })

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
      disposeDragListeners()
    })
    const cssVarsRef = createScrollbarCssVars(themeRef)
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
                    onPointerdown={this.handleYScrollMouseDown}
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
                        onPointerdown={this.handleXScrollMouseDown}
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
