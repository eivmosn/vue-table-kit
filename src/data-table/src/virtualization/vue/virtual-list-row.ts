import type { PropType, VNodeChild } from 'vue'
import type { VirtualListItemData } from '../types'
import { defineComponent, inject } from 'vue'
import { xScrollInjectionKey } from './context'

/**
 * 纵向虚拟列表中「单行」的横向列渲染。
 *
 * 通过 inject 拿到横向窗口的 start/end 索引与 getLeft，按列窗口渲染该行的
 * 可见列内容；未启用横向虚拟时渲染全部列。
 */
export const VirtualListRow = defineComponent({
  name: 'VirtualListRow',
  props: {
    index: { type: Number, default: undefined },
    item: {
      type: Object as PropType<VirtualListItemData>,
      required: true
    }
  },
  setup() {
    const injected = inject(xScrollInjectionKey)
    return {
      injected
    }
  },
  render() {
    const { injected, item } = this
    if (injected === undefined)
      return null

    const {
      startIndexRef,
      endIndexRef,
      columnsRef,
      getLeft,
      renderColRef,
      renderItemWithColsRef
    } = injected

    if (renderItemWithColsRef.value != null) {
      return renderItemWithColsRef.value({
        itemIndex: this.index ?? 0,
        startColIndex: startIndexRef.value,
        endColIndex: endIndexRef.value,
        allColumns: columnsRef.value,
        item,
        getLeft
      })
    }

    if (renderColRef.value != null) {
      const items: VNodeChild[] = []
      for (let i = startIndexRef.value; i <= endIndexRef.value; ++i) {
        const column = columnsRef.value[i]
        items.push(renderColRef.value({ column, left: getLeft(i), item }))
      }
      return items
    }

    return null
  }
})
