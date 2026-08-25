import type { CheckboxTheme } from './light'
import { self } from './light'

const checkboxDark: CheckboxTheme = {
  self() {
    return {
      ...self(),
      color: '#0000',
      colorChecked: '#1677ff',
      colorDisabled: '#303038',
      colorDisabledChecked: '#303038',
      colorTableHeader: '#18181c',
      checkMarkColor: '#fff',
      checkMarkColorDisabled: '#777780',
      checkMarkColorDisabledChecked: '#777780',
      border: '1px solid #4b4b55',
      borderDisabled: '1px solid #4b4b55',
      borderDisabledChecked: '1px solid #4b4b55',
      borderChecked: '1px solid #1677ff',
      borderFocus: '1px solid #1677ff',
      boxShadowFocus: '0 0 0 2px rgba(22, 119, 255, .3)',
      textColor: '#e0e0e6',
      textColorDisabled: '#777780'
    }
  }
}

export default checkboxDark
