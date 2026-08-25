import type { EmptyTheme } from './light'
import { self } from './light'

const emptyDark: EmptyTheme = {
  self() {
    return {
      ...self(),
      textColor: '#777780'
    }
  }
}

export default emptyDark
