import type { DataTableTheme } from './light'
import { scrollbarDark } from '../../_internal/scrollbar/styles'
import { checkboxDark } from '../../checkbox/styles'
import { emptyDark } from '../../empty/styles'
import { radioDark } from '../../radio/styles'
import { self } from './light'

const dataTableDark: DataTableTheme = {
  peers: {
    Checkbox: checkboxDark,
    Radio: radioDark,
    Scrollbar: scrollbarDark,
    Empty: emptyDark
  },
  self() {
    return {
      ...self(),
      borderColor: '#2d2d30',
      tdColorHover: '#26262a',
      tdColorHoverColumn: '#202a33',
      tdColorHoverCross: '#263d4d',
      tdColorStriped: '#242427',
      thColor: '#26262a',
      thColorHover: '#333337',
      tdColor: '#18181c',
      tdTextColor: '#e0e0e6',
      thTextColor: '#f5f5f5',
      boxShadowAfter: 'inset 12px 0 8px -12px rgba(0, 0, 0, .36)',
      boxShadowBefore: 'inset -12px 0 8px -12px rgba(0, 0, 0, .36)'
    }
  }
}

export default dataTableDark
