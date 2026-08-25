import type { Theme } from '../../_mixins/use-theme'

function self() {
  return {
    boxShadow: 'inset 0 0 0 1px #e0e0e6',
    boxShadowActive: 'inset 0 0 0 1px #1677ff',
    boxShadowFocus: 'inset 0 0 0 1px #1677ff, 0 0 0 2px rgba(22, 119, 255, .2)',
    boxShadowHover: 'inset 0 0 0 1px #1677ff',
    boxShadowDisabled: 'inset 0 0 0 1px #e0e0e6',
    color: '#fff',
    colorDisabled: '#fafafc',
    colorActive: '#0000',
    textColor: '#333639',
    textColorDisabled: '#b5b5b5',
    dotColorActive: '#1677ff',
    dotColorDisabled: '#e0e0e6',
    radioSize: '16px',
    labelLineHeight: '16px'
  }
}

export type RadioThemeVars = ReturnType<typeof self>
const radioLight: Theme<RadioThemeVars> = { self }
export default radioLight
export type RadioTheme = typeof radioLight
