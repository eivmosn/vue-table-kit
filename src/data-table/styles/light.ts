import { scrollbarLight } from '../../_internal/scrollbar/styles'
import { checkboxLight } from '../../checkbox/styles'
import { emptyLight } from '../../empty/styles'
import { radioLight } from '../../radio/styles'

export function self() {
  return {
    thPadding: '8px 3px',
    tdPadding: '3px',
    resizableContainerSize: '8px',
    resizableSize: '3px',
    emptyPadding: '48px 0',
    lineHeight: '1.6',
    borderRadius: '3px',
    fontSize: '14px',
    borderColor: '#E2E4EB',
    tdColorHover: '#f7f7fa',
    tdColorHoverColumn: '#eef8ff',
    tdColorHoverCross: '#d9f0ff',
    tdColorStriped: '#fafafc',
    thColor: '#fafafc',
    thColorHover: '#f3f3f7',
    tdColor: '#fff',
    tdTextColor: '#333639',
    thTextColor: '#1f2225',
    thFontWeight: '500',
    thIconColorActive: '#1677ff',
    boxShadowBefore: 'inset -12px 0 8px -12px rgba(0, 0, 0, .18)',
    boxShadowAfter: 'inset 12px 0 8px -12px rgba(0, 0, 0, .18)',
    // loading
    loadingColor: '#1677ff',
    loadingSize: '28px',
    opacityLoading: '1'
  }
}

export type DataTableThemeVars = ReturnType<typeof self>

const dataTableLight = {
  peers: {
    Checkbox: checkboxLight,
    Radio: radioLight,
    Scrollbar: scrollbarLight,
    Empty: emptyLight
  },
  self
} as const

export default dataTableLight
export type DataTableTheme = typeof dataTableLight
