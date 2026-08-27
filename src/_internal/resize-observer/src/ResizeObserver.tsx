import type { PropType, VNodeChild } from 'vue'
import {
  defineComponent,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  renderSlot
} from 'vue'
import { warn } from '../../../_utils'
import delegate from './delegate'

export type ResizeObserverOnResize = (entry: ResizeObserverEntry) => void

/**
 * 表格内部的 ResizeObserver 封装组件。
 *
 * 仅作为子组件包裹需要观测尺寸的元素，不渲染额外的包裹节点；被观测目标是
 * 挂载后默认插槽元素的下一个兄弟元素。共享委托器统一管理 observer 实例。
 */
export default defineComponent({
  name: 'ResizeObserver',
  props: {
    onResize: Function as PropType<ResizeObserverOnResize>
  },
  setup(props) {
    let registered = false
    const instance = getCurrentInstance()
    const proxy = instance?.proxy

    function handleResize(entry: ResizeObserverEntry): void {
      const { onResize } = props
      if (onResize !== undefined)
        onResize(entry)
    }

    onMounted(() => {
      const el = proxy?.$el as Element | undefined
      if (el === undefined) {
        warn('resize-observer', '$el does not exist.')
        return
      }
      const target = el.nextElementSibling
      if (target !== null) {
        delegate.registerHandler(target, handleResize)
        registered = true
      }
    })

    onBeforeUnmount(() => {
      if (registered) {
        const el = proxy?.$el as Element | undefined
        const target = el?.nextElementSibling
        if (target !== null && target !== undefined)
          delegate.unregisterHandler(target)
      }
    })
  },
  render(): VNodeChild {
    return renderSlot(this.$slots, 'default')
  }
})
