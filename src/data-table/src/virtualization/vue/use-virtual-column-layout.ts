import type { ComputedRef, Ref } from 'vue'
import type { ColItem } from '../../composables/use-group-header'
import type { VirtualColumnLayout } from '../core/column-window'
import { computed } from 'vue'
import { createVirtualColumnLayout } from '../core/column-window'

/**
 * 将叶子列响应式数据接入纯横向虚拟布局算法。
 *
 * @param colsRef - 已解析宽度的叶子列引用
 * @returns 随列宽和列配置更新的虚拟列布局
 */
export function useVirtualColumnLayout(
  colsRef: Ref<ColItem[]>
): ComputedRef<VirtualColumnLayout<ColItem>> {
  return computed(() =>
    createVirtualColumnLayout(colsRef.value, {
      getFixed: col => col.fixed,
      getWidth: col => col.width
    })
  )
}
