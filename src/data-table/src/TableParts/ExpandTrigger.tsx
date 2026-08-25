import type { PropType } from 'vue'
import type { RenderExpandIcon, RowData } from '../interface'
import { defineComponent, h, inject } from 'vue'
import {
  BaseIcon,
  BaseLoading,
  IconSwitchTransition
} from '../../../_internal'
import ChevronRightIcon from '../../../_internal/icons/ChevronRight'
import { dataTableInjectionKey } from '../interface'

export default defineComponent({
  name: 'DataTableExpandTrigger',
  props: {
    clsPrefix: {
      type: String,
      required: true
    },
    expanded: Boolean,
    loading: Boolean,
    onClick: {
      type: Function as PropType<() => void>,
      required: true
    },
    renderExpandIcon: {
      type: Function as PropType<RenderExpandIcon>
    },
    rowData: {
      type: Object as PropType<RowData>,
      required: true
    }
  },
  setup() {
    const { cancelEdit } = inject(dataTableInjectionKey) ?? {}
    return { cancelEdit }
  },
  render() {
    const { clsPrefix } = this
    return (
      <div
        class={[
          `${clsPrefix}-data-table-expand-trigger`,
          this.expanded && `${clsPrefix}-data-table-expand-trigger--expanded`
        ]}
        onClick={(e: MouseEvent) => {
          e.stopPropagation()
          this.cancelEdit?.()
          this.onClick()
        }}
        onMousedown={(e) => {
          e.preventDefault()
        }}
      >
        <IconSwitchTransition>
          {{
            default: () => {
              return this.loading ? (
                <BaseLoading
                  key="loading"
                  clsPrefix={this.clsPrefix}
                  radius={85}
                  strokeWidth={15}
                  scale={0.88}
                />
              ) : this.renderExpandIcon ? (
                this.renderExpandIcon({
                  expanded: this.expanded,
                  rowData: this.rowData
                })
              ) : (
                <BaseIcon clsPrefix={clsPrefix} key="base-icon">
                  {{
                    default: () => <ChevronRightIcon />
                  }}
                </BaseIcon>
              )
            }
          }}
        </IconSwitchTransition>
      </div>
    )
  }
})
