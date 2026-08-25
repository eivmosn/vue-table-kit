import type { Theme } from '../../../_mixins'

export function self() {
  return {
    railInsetHorizontalBottom: 'auto 0px 0px 0px',
    railInsetHorizontalTop: '0px 0px auto 0px',
    railInsetVerticalRight: '0px 0px 0px auto',
    railInsetVerticalLeft: '0px auto 0px 0px',
    railColor: 'transparent',
    height: '8px',
    width: '8px',
    borderRadius: '0px',
    color: 'rgba(0, 0, 0, .25)',
    colorHover: 'rgba(0, 0, 0, .4)'
  }
}

export type ScrollbarThemeVars = ReturnType<typeof self>

const scrollbarLight: Theme<ScrollbarThemeVars> = {
  self
}

export default scrollbarLight
export type ScrollbarTheme = typeof scrollbarLight
