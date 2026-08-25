import type { ScrollbarTheme } from './light'
import { self } from './light'

const scrollbarDark: ScrollbarTheme = {
  self() {
    return {
      ...self(),
      color: 'rgba(255, 255, 255, .2)',
      colorHover: 'rgba(255, 255, 255, .3)'
    }
  }
}

export default scrollbarDark
