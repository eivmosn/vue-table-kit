import type { PropType } from 'vue'
import type { ColItem } from '../../composables/use-group-header'
import { defineComponent, h } from 'vue'

interface VirtualListHeaderTableProps {
  clsPrefix: string
  id: string
  cols: ColItem[]
  width?: string
}

/**
 * 为虚拟列表表头提供原生 table 容器和列宽布局。
 *
 * @returns 包裹虚拟表头行的表格组件
 */
export default defineComponent({
  name: 'VirtualListHeaderTable',
  props: {
    clsPrefix: { type: String, required: true },
    id: { type: String, required: true },
    cols: { type: Array as PropType<ColItem[]>, required: true },
    width: String
  },
  render() {
    const props = this as VirtualListHeaderTableProps
    return (
      <table
        style={{ tableLayout: 'fixed', width: props.width }}
        class={`${props.clsPrefix}-data-table-table`}
      >
        <colgroup>
          {props.cols.map(col => (
            <col key={col.key} style={col.style}></col>
          ))}
        </colgroup>
        <thead data-n-id={props.id} class={`${props.clsPrefix}-data-table-thead`}>
          {this.$slots.default?.()}
        </thead>
      </table>
    )
  }
})
