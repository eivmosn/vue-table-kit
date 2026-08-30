import type { TableColumn, TableColumns } from '../interface'

export type ColumnFixedSide = 'left' | 'right'

export interface ResolvedFixedColumnLayout {
  fixedByColumn: WeakMap<TableColumn, ColumnFixedSide>
  leftColumns: TableColumns
  rightColumns: TableColumns
}

/**
 * 读取列配置声明的固定方向。
 *
 * @param column - 当前列配置
 * @returns 有效的固定方向，未配置时返回 undefined
 */
function getDeclaredFixedSide(
  column: TableColumn
): ColumnFixedSide | undefined {
  return column.fixed === 'left' || column.fixed === 'right'
    ? column.fixed
    : undefined
}

/**
 * 校验一个列分组是否从父级到全部后代声明了相同固定方向。
 *
 * @param column - 当前叶子列或列分组
 * @returns 整个子树统一的固定方向，配置不完整或冲突时返回 undefined
 */
function getUniformFixedSide(column: TableColumn): ColumnFixedSide | undefined {
  const fixed = getDeclaredFixedSide(column)
  if (!fixed || !('children' in column))
    return fixed
  if (!column.children.length)
    return undefined
  return column.children.every(child => getUniformFixedSide(child) === fixed)
    ? fixed
    : undefined
}

/**
 * 为已通过校验的列子树记录最终固定方向。
 *
 * @param column - 当前列配置
 * @param fixed - 最终固定方向
 * @param fixedByColumn - 列到最终方向的映射
 */
function assignFixedSide(
  column: TableColumn,
  fixed: ColumnFixedSide,
  fixedByColumn: WeakMap<TableColumn, ColumnFixedSide>
): void {
  fixedByColumn.set(column, fixed)
  if ('children' in column) {
    column.children.forEach(child =>
      assignFixedSide(child, fixed, fixedByColumn)
    )
  }
}

/**
 * 解析用户列配置中的有效固定列，错误配置统一安全降级为普通列。
 *
 * 左固定列必须形成顶层连续前缀，右固定列必须形成顶层连续后缀；
 * 固定分组还要求父级和全部后代声明相同方向。该函数不会修改用户配置。
 *
 * @param columns - 用户传入的顶层列配置
 * @returns 最终固定方向映射及左右顶层固定列
 */
export function resolveFixedColumnLayout(
  columns: TableColumns
): ResolvedFixedColumnLayout {
  const fixedByColumn = new WeakMap<TableColumn, ColumnFixedSide>()
  const uniformSides = columns.map(getUniformFixedSide)
  const leftColumns: TableColumns = []
  const rightColumns: TableColumns = []

  let leftEnd = 0
  while (leftEnd < columns.length && uniformSides[leftEnd] === 'left') {
    leftColumns.push(columns[leftEnd])
    assignFixedSide(columns[leftEnd], 'left', fixedByColumn)
    leftEnd++
  }

  let rightStart = columns.length - 1
  while (rightStart >= leftEnd && uniformSides[rightStart] === 'right') {
    rightColumns.unshift(columns[rightStart])
    assignFixedSide(columns[rightStart], 'right', fixedByColumn)
    rightStart--
  }

  return {
    fixedByColumn,
    leftColumns,
    rightColumns
  }
}
