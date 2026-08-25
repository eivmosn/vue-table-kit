import type { RadioTheme } from './light'

const radioDark: RadioTheme = {
  self: () => ({
    boxShadow: 'inset 0 0 0 1px #4b4b55',
    boxShadowActive: 'inset 0 0 0 1px #1677ff',
    boxShadowFocus: 'inset 0 0 0 1px #1677ff, 0 0 0 2px rgba(22, 119, 255, .2)',
    boxShadowHover: 'inset 0 0 0 1px #1677ff',
    boxShadowDisabled: 'inset 0 0 0 1px #4b4b55',
    color: '#18181c',
    colorDisabled: '#303038',
    colorActive: '#0000',
    textColor: '#e0e0e6',
    textColorDisabled: '#777780',
    dotColorActive: '#1677ff',
    dotColorDisabled: '#4b4b55',
    radioSize: '16px',
    labelLineHeight: '16px'
  })
}
export default radioDark
