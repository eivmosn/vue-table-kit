import type { ComputedRef, Ref } from 'vue'
import type { MergedTheme } from '../../../_mixins'
import type { ScrollbarTheme } from '../styles'
import { depx } from 'seemly'
import { computed } from 'vue'

/** 滚动条尺寸/位置状态计算所需的依赖。 */
export interface BarStateContext {
  containerHeightRef: Ref<number | null>
  contentHeightRef: Ref<number | null>
  yRailSizeRef: Ref<number | null>
  containerWidthRef: Ref<number | null>
  contentWidthRef: Ref<number | null>
  xRailSizeRef: Ref<number | null>
  containerScrollTopRef: Ref<number>
  containerScrollLeftRef: Ref<number>
  isShowXBarRef: Ref<boolean>
  isShowYBarRef: Ref<boolean>
  themeRef: ComputedRef<MergedTheme<ScrollbarTheme>>
  getTrigger: () => 'none' | 'hover'
}

/** 创建滚动条尺寸与位置的状态，逻辑与原组件内 computed 一一对应。 */
export function createBarState(context: BarStateContext) {
  const {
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
    getTrigger
  } = context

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
    return getTrigger() === 'none' || isShowXBarRef.value
  })
  const mergedShowYBarRef = computed(() => {
    return getTrigger() === 'none' || isShowYBarRef.value
  })

  return {
    yBarSizeRef,
    yBarSizePxRef,
    xBarSizeRef,
    xBarSizePxRef,
    yBarTopRef,
    yBarTopPxRef,
    xBarLeftRef,
    xBarLeftPxRef,
    needYBarRef,
    needXBarRef,
    mergedShowXBarRef,
    mergedShowYBarRef
  }
}
