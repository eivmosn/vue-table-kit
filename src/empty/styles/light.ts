import type { Theme } from '../../_mixins'

export function self() {
  return {
    fontSize: '14px',
    textColor: '#999'
  }
}

export type EmptyThemeVars = ReturnType<typeof self>

const emptyLight: Theme<EmptyThemeVars> = {
  self
}

export default emptyLight
export type EmptyTheme = typeof emptyLight
