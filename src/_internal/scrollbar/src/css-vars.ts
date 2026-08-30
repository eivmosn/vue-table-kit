import type { ComputedRef } from 'vue'
import type { MergedTheme } from '../../../_mixins'
import type { ScrollbarTheme } from '../styles'
import { getPadding } from 'seemly'
import { computed } from 'vue'

/** 由滚动条主题生成 CSS 变量，逻辑与原组件内 cssVarsRef 一致。 */
export function createScrollbarCssVars(
  themeRef: ComputedRef<MergedTheme<ScrollbarTheme>>
) {
  return computed(() => {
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
}
