import type { PropType } from 'vue'
import type { EmptyTheme } from '../styles'
import { computed, defineComponent, h } from 'vue'
import { useTheme } from '../../_mixins'
import { namespace } from '../../_utils/cssr'
import { emptyLight } from '../styles'
import style from './styles/index.cssr'

export const emptyProps = {
  theme: Object as PropType<EmptyTheme>
}

export default defineComponent({
  name: 'Empty',
  props: emptyProps,
  setup(props) {
    const mergedClsPrefixRef = computed(() => namespace)
    const themeRef = useTheme(
      '-empty',
      style,
      emptyLight,
      props
    )
    const cssVarsRef = computed(() => {
      const {
        self: {
          fontSize,
          textColor
        }
      } = themeRef.value
      return {
        '--i-font-size': fontSize,
        '--i-text-color': textColor
      }
    })
    return {
      mergedClsPrefix: mergedClsPrefixRef,
      cssVars: cssVarsRef
    }
  },
  render() {
    const { mergedClsPrefix } = this
    return (
      <div
        class={`${mergedClsPrefix}-empty`}
        style={this.cssVars as any}
      >
        No Data
      </div>
    )
  }
})
