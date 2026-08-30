import type { PropType } from 'vue'
import type { RowKey } from '../interface'
import { defineComponent, h, inject } from 'vue'
import { Checkbox } from '../../../checkbox'
import {
  dataTableCheckKey,
  dataTableThemeKey
} from '../interface'

// Extract the checkbox to avoid useless rendering in table body
export default defineComponent({
  name: 'DataTableBodyCheckbox',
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
      type: Function as PropType<
        (checked: boolean, e: MouseEvent | KeyboardEvent) => void
      >,
      required: true
    }
  },
  setup(props) {
    const { mergedThemeRef } = inject(dataTableThemeKey)!
    const {
      mergedCheckedRowKeySetRef,
      mergedInderminateRowKeySetRef
    } = inject(dataTableCheckKey)!
    return () => {
      const { rowKey } = props
      return (
        <Checkbox
          theme={mergedThemeRef.value.peers.Checkbox}
          privateInsideTable
          disabled={props.disabled}
          indeterminate={mergedInderminateRowKeySetRef.value.has(rowKey)}
          checked={mergedCheckedRowKeySetRef.value.has(rowKey)}
          onUpdateChecked={props.onUpdateChecked}
        />
      )
    }
  }
})
