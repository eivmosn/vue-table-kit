import type { ExtractPropTypes, PropType, Ref } from 'vue'
import type { MaybeArray } from '../../_utils'
import { useMemo, useMergedState } from 'vooks'
import { computed, ref, toRef, watchEffect } from 'vue'
import { call, warnOnce } from '../../_utils'
import { namespace } from '../../_utils/cssr'

export const radioBaseProps = {
  name: String,
  value: {
    type: [String, Number, Boolean] as PropType<string | number | boolean>,
    default: 'on'
  },
  checked: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined
  },
  defaultChecked: Boolean,
  disabled: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined
  },
  onUpdateChecked: [Function, Array] as PropType<
    undefined | MaybeArray<(value: boolean) => void>
  >,
  'onUpdate:checked': [Function, Array] as PropType<
    undefined | MaybeArray<(value: boolean) => void>
  >,
  // deprecated
  checkedValue: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined
  }
} as const

export interface UseRadio {
  mergedClsPrefix: Ref<string>
  inputRef: Ref<HTMLElement | null>
  mergedName: Ref<string | undefined>
  mergedDisabled: Ref<boolean>
  renderSafeChecked: Ref<boolean>
  focus: Ref<boolean>
  handleRadioInputChange: () => void
  handleRadioInputBlur: () => void
  handleRadioInputFocus: () => void
}

function setup(props: ExtractPropTypes<typeof radioBaseProps>): UseRadio {
  if (__DEV__) {
    watchEffect(() => {
      if (props.checkedValue !== undefined) {
        warnOnce(
          'radio',
          '`checked-value` is deprecated, please use `checked` instead.'
        )
      }
    })
  }
  const mergedClsPrefixRef = computed(() => namespace)
  const mergedDisabledRef = computed(() => props.disabled ?? false)
  const inputRef = ref<HTMLInputElement | null>(null)
  const uncontrolledCheckedRef = ref(props.defaultChecked)
  const controlledCheckedRef = toRef(props, 'checked')
  const mergedCheckedRef = useMergedState(
    controlledCheckedRef,
    uncontrolledCheckedRef
  )
  const renderSafeCheckedRef = useMemo(() => {
    return mergedCheckedRef.value
  })
  const mergedNameRef = useMemo(() => props.name)
  const focusRef = ref(false)
  function doUpdateChecked(): void {
    const { onUpdateChecked, 'onUpdate:checked': _onUpdateChecked } = props
    if (onUpdateChecked)
      call(onUpdateChecked, true)
    if (_onUpdateChecked)
      call(_onUpdateChecked, true)
    uncontrolledCheckedRef.value = true
  }
  function toggle(): void {
    if (mergedDisabledRef.value)
      return
    if (!renderSafeCheckedRef.value) {
      doUpdateChecked()
    }
  }
  function handleRadioInputChange(): void {
    toggle()
    // Restore element check prop's value to current state, since if doesn't
    // reflect current VNode. If not, bug will happens in component with element
    // that has internal state such as <input />.
    if (inputRef.value) {
      inputRef.value.checked = renderSafeCheckedRef.value
    }
  }
  function handleRadioInputBlur(): void {
    focusRef.value = false
  }
  function handleRadioInputFocus(): void {
    focusRef.value = true
  }
  return {
    mergedClsPrefix: mergedClsPrefixRef,
    inputRef,
    mergedName: mergedNameRef,
    mergedDisabled: mergedDisabledRef,
    renderSafeChecked: renderSafeCheckedRef,
    focus: focusRef,
    handleRadioInputChange,
    handleRadioInputBlur,
    handleRadioInputFocus
  }
}

export type RadioBaseProps = ExtractPropTypes<typeof radioBaseProps>
export { setup }
