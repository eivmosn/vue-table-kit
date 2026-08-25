import type { CSSProperties, PropType } from 'vue'
import type { MaybeArray } from '../../_utils'
import type { CheckboxTheme } from '../styles'
import { on } from 'evtd'
import { createId } from 'seemly'
import { useMemo, useMergedState } from 'vooks'
import {
  computed,
  defineComponent,
  h,
  ref,
  toRef,
  watchEffect
} from 'vue'
import { IconSwitchTransition } from '../../_internal'
import { useTheme } from '../../_mixins'
import { call, resolveWrappedSlot, warnOnce } from '../../_utils'
import { namespace } from '../../_utils/cssr'
import { checkboxLight } from '../styles'
import renderCheckMark from './CheckMark'
import renderLineMark from './LineMark'
import style from './styles/index.cssr'

type OnUpdateChecked = (
  value: string & number & boolean,
  e: MouseEvent | KeyboardEvent
) => void

type OnUpdateCheckedImpl = (
  value: string | number | boolean,
  e: MouseEvent | KeyboardEvent
) => void

interface CheckboxInst {
  focus: () => void
  blur: () => void
}

export const checkboxProps = {
  theme: Object as PropType<CheckboxTheme>,
  checked: {
    type: [Boolean, String, Number] as PropType<
      boolean | string | number | undefined
    >,
    default: undefined
  },
  defaultChecked: {
    type: [Boolean, String, Number] as PropType<boolean | string | number>,
    default: false
  },
  value: [String, Number] as PropType<string | number>,
  disabled: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined
  },
  indeterminate: Boolean,
  label: String,
  focusable: {
    type: Boolean,
    default: true
  },
  checkedValue: {
    type: [Boolean, String, Number],
    default: true
  },
  uncheckedValue: {
    type: [Boolean, String, Number],
    default: false
  },
  'onUpdate:checked': [Function, Array] as PropType<
    MaybeArray<OnUpdateChecked>
  >,
  onUpdateChecked: [Function, Array] as PropType<MaybeArray<OnUpdateChecked>>,
  // private
  privateInsideTable: Boolean,
  // deprecated
  onChange: [Function, Array] as PropType<MaybeArray<OnUpdateChecked>>
}

export default defineComponent({
  name: 'Checkbox',
  props: checkboxProps,
  setup(props) {
    if (__DEV__) {
      watchEffect(() => {
        if (props.onChange) {
          warnOnce(
            'checkbox',
            '`on-change` is deprecated, please use `on-update:checked` instead.'
          )
        }
      })
    }
    const selfRef = ref<HTMLDivElement | null>(null)
    const mergedClsPrefixRef = computed(() => namespace)
    const uncontrolledCheckedRef = ref(props.defaultChecked)
    const controlledCheckedRef = toRef(props, 'checked')
    const mergedCheckedRef = useMergedState(
      controlledCheckedRef,
      uncontrolledCheckedRef
    )
    const renderedCheckedRef = useMemo(() => {
      return mergedCheckedRef.value === props.checkedValue
    })
    const mergedDisabledRef = computed(() => props.disabled ?? false)
    const themeRef = useTheme(
      '-checkbox',
      style,
      checkboxLight,
      props
    )
    function toggle(e: MouseEvent | KeyboardEvent): void {
      const {
        onChange,
        'onUpdate:checked': _onUpdateCheck,
        onUpdateChecked
      } = props
      const nextChecked = renderedCheckedRef.value
        ? props.uncheckedValue
        : props.checkedValue
      if (_onUpdateCheck)
        call(_onUpdateCheck as OnUpdateCheckedImpl, nextChecked, e)
      if (onUpdateChecked)
        call(onUpdateChecked as OnUpdateCheckedImpl, nextChecked, e)
      if (onChange)
        call(onChange as OnUpdateCheckedImpl, nextChecked, e)
      uncontrolledCheckedRef.value = nextChecked
    }
    function handleClick(e: MouseEvent): void {
      if (!mergedDisabledRef.value) {
        toggle(e)
      }
    }
    function handleKeyUp(e: KeyboardEvent): void {
      if (mergedDisabledRef.value)
        return
      switch (e.key) {
        case ' ':
        case 'Enter':
          toggle(e)
      }
    }
    function handleKeyDown(e: KeyboardEvent): void {
      switch (e.key) {
        case ' ':
          e.preventDefault()
      }
    }
    const exposedMethods: CheckboxInst = {
      focus: () => {
        selfRef.value?.focus()
      },
      blur: () => {
        selfRef.value?.blur()
      }
    }
    const cssVarsRef = computed(() => {
      const theme = themeRef.value
      const {

        self: {
          borderRadius,
          color,
          colorChecked,
          colorDisabled,
          colorTableHeader,
          checkMarkColor,
          checkMarkColorDisabled,
          border,
          borderFocus,
          borderDisabled,
          borderChecked,
          boxShadowFocus,
          textColor,
          textColorDisabled,
          checkMarkColorDisabledChecked,
          colorDisabledChecked,
          borderDisabledChecked,
          labelPadding,
          labelLineHeight,
          labelFontWeight,
          fontSize,
          size
        }
      } = theme
      return {
        '--i-label-line-height': labelLineHeight,
        '--i-label-font-weight': labelFontWeight,
        '--i-size': size,
        '--i-bezier': 'cubic-bezier(.4, 0, .2, 1)',
        '--i-border-radius': borderRadius,
        '--i-border': border,
        '--i-border-checked': borderChecked,
        '--i-border-focus': borderFocus,
        '--i-border-disabled': borderDisabled,
        '--i-border-disabled-checked': borderDisabledChecked,
        '--i-box-shadow-focus': boxShadowFocus,
        '--i-color': color,
        '--i-color-checked': colorChecked,
        '--i-color-table': colorTableHeader,
        '--i-color-disabled': colorDisabled,
        '--i-color-disabled-checked': colorDisabledChecked,
        '--i-text-color': textColor,
        '--i-text-color-disabled': textColorDisabled,
        '--i-check-mark-color': checkMarkColor,
        '--i-check-mark-color-disabled': checkMarkColorDisabled,
        '--i-check-mark-color-disabled-checked': checkMarkColorDisabledChecked,
        '--i-font-size': fontSize,
        '--i-label-padding': labelPadding
      }
    })
    return Object.assign(exposedMethods, {
      selfRef,
      mergedClsPrefix: mergedClsPrefixRef,
      mergedDisabled: mergedDisabledRef,
      renderedChecked: renderedCheckedRef,
      mergedTheme: themeRef,
      labelId: createId(),
      handleClick,
      handleKeyUp,
      handleKeyDown,
      cssVars: cssVarsRef
    })
  },
  render() {
    const {
      $slots,
      renderedChecked,
      mergedDisabled,
      indeterminate,
      privateInsideTable,
      cssVars,
      labelId,
      label,
      mergedClsPrefix,
      focusable,
      handleKeyUp,
      handleKeyDown,
      handleClick
    } = this
    const labelNode = resolveWrappedSlot($slots.default, (children) => {
      if (label || children) {
        return (
          <span class={`${mergedClsPrefix}-checkbox__label`} id={labelId}>
            {label || children}
          </span>
        )
      }
      return null
    })
    return (
      <div
        ref="selfRef"
        class={[
          `${mergedClsPrefix}-checkbox`,
          renderedChecked && `${mergedClsPrefix}-checkbox--checked`,
          mergedDisabled && `${mergedClsPrefix}-checkbox--disabled`,
          indeterminate && `${mergedClsPrefix}-checkbox--indeterminate`,
          privateInsideTable && `${mergedClsPrefix}-checkbox--inside-table`,
          labelNode && `${mergedClsPrefix}-checkbox--show-label`
        ]}
        tabindex={mergedDisabled || !focusable ? undefined : 0}
        role="checkbox"
        aria-checked={indeterminate ? 'mixed' : renderedChecked}
        aria-labelledby={labelId}
        style={cssVars as CSSProperties}
        onKeyup={handleKeyUp}
        onKeydown={handleKeyDown}
        onClick={handleClick}
        onMousedown={() => {
          on(
            'selectstart',
            window,
            (e: Event): void => {
              e.preventDefault()
            },
            {
              once: true
            }
          )
        }}
      >
        <div class={`${mergedClsPrefix}-checkbox-box-wrapper`}>
          &nbsp;
          <div class={`${mergedClsPrefix}-checkbox-box`}>
            <IconSwitchTransition>
              {{
                default: () =>
                  this.indeterminate ? (
                    <div
                      key="indeterminate"
                      class={`${mergedClsPrefix}-checkbox-icon`}
                    >
                      {renderLineMark()}
                    </div>
                  ) : (
                    <div key="check" class={`${mergedClsPrefix}-checkbox-icon`}>
                      {renderCheckMark()}
                    </div>
                  )
              }}
            </IconSwitchTransition>
            <div class={`${mergedClsPrefix}-checkbox-box__border`} />
          </div>
        </div>
        {labelNode}
      </div>
    )
  }
})
