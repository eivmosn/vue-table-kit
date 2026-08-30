import type { ColumnKey, TableColumn } from '../interface'
import { ref } from 'vue'
import { isColumnResizable, isShowLineColumn } from '../utils/index'

export function useResizable(getShowLineKeys?: () => ReadonlySet<ColumnKey>) {
  const resizableWidthsRef = ref<Record<ColumnKey, number>>({})
  function getResizableWidth(key: ColumnKey): number | undefined {
    return resizableWidthsRef.value[key]
  }
  function doUpdateResizableWidth(
    column: TableColumn,
    width: number,
    fixed?: 'left' | 'right' | false
  ): void {
    // showLine 列二次拦截：即使误触发了 resize 也拒绝写入宽度
    const showLineKeys = getShowLineKeys?.()
    if (showLineKeys && isShowLineColumn(column, showLineKeys))
      return
    if (isColumnResizable(column, fixed) && 'key' in column) {
      resizableWidthsRef.value[column.key] = width
    }
  }
  function clearResizableWidth(): void {
    resizableWidthsRef.value = {}
  }
  return {
    getResizableWidth,
    doUpdateResizableWidth,
    clearResizableWidth
  }
}
