import type { ComputedRef, Ref } from 'vue'
import type { TreeMate } from '../../../tree/src'
import type { DataTableSetupProps, InternalRowData } from '../interface'
import type { ColItem } from './use-group-header'
import { computed } from 'vue'

export const AUTO_VIRTUAL_SCROLL_ROW_THRESHOLD = 100
export const AUTO_VIRTUAL_SCROLL_COLUMN_THRESHOLD = 20

/**
 * 创建表格纵向与横向虚拟滚动的最终启用状态。
 *
 * 合并单元格由独立的稀疏布局处理，不再改变自动虚拟化的阈值判断。
 *
 * @param props - 数据表格属性
 * @param treeMateRef - 包含全部树节点的数据模型
 * @param colsRef - 已展开的叶子列
 * @returns 最终纵向与横向虚拟滚动状态
 */
export function useAutoVirtualScroll(
  props: DataTableSetupProps,
  treeMateRef: Ref<TreeMate<InternalRowData>>,
  colsRef: Ref<ColItem[]>
): {
  virtualScrollRef: ComputedRef<boolean>
  virtualScrollXRef: ComputedRef<boolean>
} {
  const virtualScrollRef = computed(() => {
    // 无边界高度时纵向虚拟滚动算法不生效（表头会隐藏），强制不开启
    const hasBoundedHeight
      = props.flexHeight
        || props.maxHeight !== undefined
        || props.minHeight !== undefined
    if (!hasBoundedHeight)
      return false
    if (props.virtualScroll !== 'auto')
      return props.virtualScroll
    const cols = colsRef.value
    const columnVirtualizationRequested
      = props.virtualScrollX === true
        || (props.virtualScrollX === 'auto'
          && cols.length >= AUTO_VIRTUAL_SCROLL_COLUMN_THRESHOLD)
    return (
      treeMateRef.value.treeNodeMap.size
      >= AUTO_VIRTUAL_SCROLL_ROW_THRESHOLD
      || columnVirtualizationRequested
    )
  })
  const virtualScrollXRef = computed(() => {
    if (props.virtualScrollX !== 'auto')
      return props.virtualScrollX
    return (
      virtualScrollRef.value
      && colsRef.value.length >= AUTO_VIRTUAL_SCROLL_COLUMN_THRESHOLD
    )
  })
  return {
    virtualScrollRef,
    virtualScrollXRef
  }
}
