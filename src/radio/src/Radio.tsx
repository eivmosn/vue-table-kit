import type { CSSProperties, PropType } from 'vue'
import type { RadioTheme } from '../styles'
import { computed, defineComponent, h } from 'vue'
import { useTheme } from '../../_mixins'
import { radioLight } from '../styles'
import style from './styles/radio.cssr'
import { radioBaseProps, setup } from './use-radio'

export const radioProps = {
  theme: Object as PropType<RadioTheme>,
  ...radioBaseProps
} as const

export default defineComponent({
  name: 'Radio',
  props: radioProps,
  setup(props) {
    const radio = setup(props)
    const themeRef = useTheme(
      '-radio',
      style,
      radioLight,
      props
    )
    const cssVarsRef = computed(() => {
      const {

        self: {
          boxShadow,
          boxShadowActive,
          boxShadowDisabled,
          boxShadowFocus,
          boxShadowHover,
          color,
          colorDisabled,
          colorActive,
          textColor,
          textColorDisabled,
          dotColorActive,
          dotColorDisabled,
          radioSize
        }
      } = themeRef.value
      return {
        '--i-bezier': 'cubic-bezier(.4, 0, .2, 1)',
        '--i-box-shadow': boxShadow,
        '--i-box-shadow-active': boxShadowActive,
        '--i-box-shadow-disabled': boxShadowDisabled,
        '--i-box-shadow-focus': boxShadowFocus,
        '--i-box-shadow-hover': boxShadowHover,
        '--i-color': color,
        '--i-color-active': colorActive,
        '--i-color-disabled': colorDisabled,
        '--i-dot-color-active': dotColorActive,
        '--i-dot-color-disabled': dotColorDisabled,
        '--i-radio-size': radioSize,
        '--i-text-color': textColor,
        '--i-text-color-disabled': textColorDisabled
      }
    })
    return Object.assign(radio, {
      cssVars: cssVarsRef
    })
  },
  render() {
    const { mergedClsPrefix } = this
    return (
      <label
        class={[
          `${mergedClsPrefix}-radio`,
          this.mergedDisabled && `${mergedClsPrefix}-radio--disabled`,
          this.renderSafeChecked && `${mergedClsPrefix}-radio--checked`,
          this.focus && `${mergedClsPrefix}-radio--focus`
        ]}
        style={this.cssVars as CSSProperties}
      >
        <div class={`${mergedClsPrefix}-radio__dot-wrapper`}>
          <div
            class={[
              `${mergedClsPrefix}-radio__dot`,
              this.renderSafeChecked && `${mergedClsPrefix}-radio__dot--checked`
            ]}
          />
          <input
            ref="inputRef"
            type="radio"
            class={`${mergedClsPrefix}-radio-input`}
            value={this.value}
            name={this.mergedName}
            checked={this.renderSafeChecked}
            disabled={this.mergedDisabled}
            onChange={this.handleRadioInputChange}
            onFocus={this.handleRadioInputFocus}
            onBlur={this.handleRadioInputBlur}
          />
        </div>
      </label>
    )
  }
})
