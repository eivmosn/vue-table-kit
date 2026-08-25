import type { Theme } from '../../_mixins'

export function self() {
  return {
    size: '16px',
    fontSize: '14px',
    labelPadding: '0 8px',
    labelFontWeight: '400',
    labelLineHeight: '1.6',
    borderRadius: '2px',
    color: '#fff',
    colorChecked: '#1677ff',
    colorDisabled: '#fafafc',
    colorDisabledChecked: '#fafafc',
    colorTableHeader: '#fff',
    checkMarkColor: '#fff',
    checkMarkColorDisabled: '#b5b5b5',
    checkMarkColorDisabledChecked: '#b5b5b5',
    border: '1px solid #e0e0e6',
    borderDisabled: '1px solid #e0e0e6',
    borderDisabledChecked: '1px solid #e0e0e6',
    borderChecked: '1px solid #1677ff',
    borderFocus: '1px solid #1677ff',
    boxShadowFocus: '0 0 0 2px rgba(22, 119, 255, .3)',
    textColor: '#333639',
    textColorDisabled: '#b5b5b5'
  }
}

export type CheckboxThemeVars = ReturnType<typeof self>

const checkboxLight: Theme<CheckboxThemeVars> = {
  self
}

export default checkboxLight
export type CheckboxTheme = typeof checkboxLight
