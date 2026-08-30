import type { ComputedRef, Ref } from 'vue'
import type {
  ColumnKey,
  TableColumn,
  TableColumns
} from '../interface'
import type { ColItem } from './use-group-header'
import { computed } from 'vue'
import { clampValueFollowCSSRules, getNumberColWidth } from '../utils/index'

const DEFAULT_COLUMN_WIDTH = 128

/**
 * 解析叶子列最终参与布局计算的像素宽度。
 *
 * @param column - 当前叶子列配置
 * @param resizedWidth - 用户拖拽后保存的内部列宽
 * @returns 初始宽度应用约束、拖拽宽度保留布局换算后的像素值
 */
export function resolveTableColumnWidth(
  column: TableColumn,
  resizedWidth?: number
): number {
  // 拖拽宽度已经在 resize 算法中完成约束和布局换算，必须原样参与
  // colgroup 与 scrollX 计算，否则再次 clamp 会让预览和落点产生偏差。
  if (resizedWidth !== undefined) {
    return Number.isFinite(resizedWidth) ? Math.max(0, resizedWidth) : 0
  }
  const configuredWidth = getNumberColWidth(column)
  const baseWidth = configuredWidth ?? DEFAULT_COLUMN_WIDTH
  const constrainedWidth = clampValueFollowCSSRules(
    baseWidth,
    column.minWidth,
    column.maxWidth
  )
  return Number.isFinite(constrainedWidth)
    ? Math.max(0, constrainedWidth)
    : DEFAULT_COLUMN_WIDTH
}

/**
 * 递归累计分组表头中的全部叶子列宽度。
 *
 * @param columns - 支持多级嵌套的表格列配置
 * @param getResizableWidth - 根据列标识读取拖拽后的内部宽度
 * @returns 表格横向滚动所需的最小内容宽度
 */
export function calculateTableScrollX(
  columns: TableColumns,
  getResizableWidth: (key: ColumnKey) => number | undefined
): number {
  return columns.reduce((totalWidth, column) => {
    if ('children' in column) {
      return (
        totalWidth + calculateTableScrollX(column.children, getResizableWidth)
      )
    }
    const resizedWidth
      = 'key' in column ? getResizableWidth(column.key) : undefined
    return totalWidth + resolveTableColumnWidth(column, resizedWidth)
  }, 0)
}

/**
 * 创建表格自动横向滚动宽度。
 *
 * @param props - 数据表格属性
 * @param colsRef - 已解析完成的叶子列布局
 * @returns 自动宽度和最终生效宽度
 */
export function useScrollX(colsRef: Ref<ColItem[]>): {
  autoScrollXRef: ComputedRef<number>
  mergedScrollXRef: ComputedRef<string | number>
} {
  const autoScrollXRef = computed(() => {
    return colsRef.value.reduce((width, column) => {
      return width + column.width
    }, 0)
  })
  const mergedScrollXRef = computed(() => {
    return autoScrollXRef.value
  })
  return {
    autoScrollXRef,
    mergedScrollXRef
  }
}
