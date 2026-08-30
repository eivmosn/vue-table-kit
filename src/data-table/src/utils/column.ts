import type { CSSProperties } from 'vue'
import type {
  ColumnKey,
  SummaryCell,
  SummaryRowData,
  TableBaseColumn,
  TableColumn,
  TableExpandColumn,
  TableIndexColumn,
  TableSelectionColumn
} from '../interface'
import { depx } from 'seemly'
import { formatLength } from '../../../_utils'

export const SELECTION_COL_WIDTH = 40
export const EXPAND_COL_WIDTH = 40
export const INDEX_COL_WIDTH = 40
export const DEFAULT_RESIZABLE_COLUMN_MIN_WIDTH = 40

export function getNumberColWidth(col: TableColumn): number | undefined {
  if (col.type === 'selection') {
    return col.width === undefined ? SELECTION_COL_WIDTH : depx(col.width)
  }
  if (col.type === 'expand') {
    return col.width === undefined ? EXPAND_COL_WIDTH : depx(col.width)
  }
  if (col.type === 'index') {
    return col.width === undefined ? INDEX_COL_WIDTH : depx(col.width)
  }
  if ('children' in col)
    return undefined
  if (typeof col.width === 'string') {
    return depx(col.width)
  }
  return col.width
}

export function getStringColWidth(col: TableColumn): string | undefined {
  if (col.type === 'selection') {
    return formatLength(col.width ?? SELECTION_COL_WIDTH)
  }
  if (col.type === 'expand') {
    return formatLength(col.width ?? EXPAND_COL_WIDTH)
  }
  if (col.type === 'index') {
    return formatLength(col.width ?? INDEX_COL_WIDTH)
  }
  if ('children' in col) {
    return undefined
  }
  return formatLength(col.width)
}

export function getColKey(col: TableColumn): string | number {
  if (col.type === 'selection')
    return '__n_selection__'
  if (col.type === 'expand')
    return '__n_expand__'
  if (col.type === 'index')
    return '__n_index__'
  return col.key
}

/**
 * 读取汇总行单元格。功能列同时支持公开 type key（selection/index/expand）
 * 和内部列 key，普通列使用自身 key。
 */
export function getSummaryCell(
  cells: SummaryRowData,
  column: TableColumn
): SummaryCell | undefined {
  const internalKey = getColKey(column)
  const cell = cells[internalKey]
  if (cell)
    return cell
  if (column.type)
    return cells[column.type]
  return undefined
}

// priority: min-width > max-width > width
export function clampValueFollowCSSRules(
  value: number,
  min?: number | string,
  max?: number | string
): number {
  if (max !== undefined) {
    value = Math.min(
      value,
      typeof max === 'number' ? max : Number.parseFloat(max)
    )
  }
  if (min !== undefined) {
    value = Math.max(
      value,
      typeof min === 'number' ? min : Number.parseFloat(min)
    )
  }
  return value
}

export function createCustomWidthStyle(
  column:
    | TableBaseColumn
    | TableSelectionColumn
    | TableExpandColumn
    | TableIndexColumn,
  resizedWidth?: string
): CSSProperties {
  if (resizedWidth !== undefined) {
    return {
      width: resizedWidth,
      minWidth: resizedWidth,
      maxWidth: resizedWidth
    }
  }
  const width = getStringColWidth(column)
  const { minWidth, maxWidth } = column
  return {
    width,
    minWidth: formatLength(minWidth) || width,
    maxWidth: formatLength(maxWidth)
  }
}

/**
 * 判断当前列是否允许调整宽度，固定列和非叶子列始终禁止拖拽。
 *
 * @param column - 当前表格列配置
 * @returns 当前列是否允许显示并提交列宽拖拽
 */
export function isColumnResizable(
  column: TableColumn,
  fixed: 'left' | 'right' | false | undefined = column.fixed,
  showLineKeys?: ReadonlySet<ColumnKey>
): boolean {
  if ('children' in column && !!column.children.length)
    return false
  if (showLineKeys && isShowLineColumn(column, showLineKeys))
    return false
  return !fixed && !!column.resizable
}

/**
 * 判断某列是否属于 showLine 指定的列。
 *
 * showLine 仅对固定列生效：普通列按 key 匹配，功能列（selection/expand/index）
 * 按 type 匹配，且列必须配置了 fixed（left 或 right），否则忽略。
 *
 * @param column - 当前表格列配置
 * @param showLineKeys - showLine 的列标识集合
 * @returns 是否属于 showLine 列
 */
export function isShowLineColumn(
  column: TableColumn,
  showLineKeys: ReadonlySet<ColumnKey>
): boolean {
  // 只有 fixed 列才可能是 showLine 列
  if (column.fixed !== 'left' && column.fixed !== 'right')
    return false
  if (column.type === 'selection')
    return showLineKeys.has('selection')
  if (column.type === 'expand')
    return showLineKeys.has('expand')
  if (column.type === 'index')
    return showLineKeys.has('index')
  if ('key' in column)
    return showLineKeys.has(column.key)
  return false
}
