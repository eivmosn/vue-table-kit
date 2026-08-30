import type { PropType } from 'vue'
import type { RowKey } from '../interface'
import { defineComponent, h, inject } from 'vue'
import { Radio } from '../../../radio'
import {
  dataTableCheckKey,
  dataTableThemeKey
} from '../interface'

// Extract the radio to avoid useless rendering in table body
export default defineComponent({
  name: 'DataTableBodyRadio',
  props: {
    rowKey: {
      type: [String, Number] as PropType<RowKey>,
      required: true
    },
    disabled: {
      type: Boolean,
      required: true
    },
    onUpdateChecked: {
      type: Function as PropType<(checked: boolean) => void>,
      required: true
    }
  },
  setup(props) {
    const { componentId, mergedThemeRef } = inject(dataTableThemeKey)!
    const { mergedCheckedRowKeySetRef } = inject(dataTableCheckKey)!
    return () => {
      const { rowKey } = props
      return (
        <Radio
          theme={mergedThemeRef.value.peers.Radio}
          name={componentId}
          disabled={props.disabled}
          checked={mergedCheckedRowKeySetRef.value.has(rowKey)}
          onUpdateChecked={props.onUpdateChecked}
        />
      )
    }
  }
})
