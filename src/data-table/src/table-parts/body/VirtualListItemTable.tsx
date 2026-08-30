import type { PropType } from 'vue'
import type { ColItem } from '../../composables/use-group-header'
import { defineComponent, h } from 'vue'

interface VirtualListItemTableProps {
  clsPrefix: string
  id: string
  cols: ColItem[]
  width?: string
  onMouseleave?: (event: MouseEvent) => void
  onMouseover?: (event: MouseEvent) => void
}

/**
 * 为虚拟列表的可见行提供原生 table 容器和列宽布局。
 *
 * @returns 包裹虚拟行的表格组件
 */
export default defineComponent({
  name: 'VirtualListItemTable',
  props: {
    clsPrefix: { type: String, required: true },
    id: { type: String, required: true },
    cols: { type: Array as PropType<ColItem[]>, required: true },
    width: String,
    onMouseleave: Function as PropType<(event: MouseEvent) => void>,
    onMouseover: Function as PropType<(event: MouseEvent) => void>
  },
  render() {
    const props = this as VirtualListItemTableProps
    return (
      <table
        style={{ minWidth: '100%', tableLayout: 'fixed', width: props.width }}
        class={`${props.clsPrefix}-data-table-table`}
        onMouseleave={props.onMouseleave}
        onMouseover={props.onMouseover}
      >
        <colgroup>
          {props.cols.map(col => (
            <col key={col.key} style={col.style}></col>
          ))}
        </colgroup>
        <tbody data-n-id={props.id} class={`${props.clsPrefix}-data-table-tbody`}>
          {this.$slots.default?.()}
        </tbody>
      </table>
    )
  }
})
