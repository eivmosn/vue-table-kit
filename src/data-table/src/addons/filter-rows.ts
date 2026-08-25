export type DataTableRowFilter<T> = (row: T, index: number) => boolean
export type DataTableFilterMode = 'and' | 'or'

/**
 * 将单条或多条过滤规则统一为只读数组。
 *
 * @param filters - 外部传入的过滤规则
 * @returns 可顺序执行的过滤规则数组
 */
function normalizeFilters<T>(
  filters: DataTableRowFilter<T> | readonly DataTableRowFilter<T>[]
): readonly DataTableRowFilter<T>[] {
  return typeof filters === 'function' ? [filters] : filters
}

/**
 * 按外部规则过滤行数据，不修改原数组。
 *
 * @param rows - 原始行数据
 * @param filters - 单条或多条过滤规则
 * @param mode - 多规则之间的组合方式
 * @returns 过滤后的新数组
 */
export function filterDataTableRows<T>(
  rows: readonly T[],
  filters: DataTableRowFilter<T> | readonly DataTableRowFilter<T>[],
  mode: DataTableFilterMode = 'and'
): T[] {
  const normalizedFilters = normalizeFilters(filters)
  if (normalizedFilters.length === 0)
    return rows.slice()
  return rows.filter((row, index) => {
    if (mode === 'or')
      return normalizedFilters.some(filter => filter(row, index))
    return normalizedFilters.every(filter => filter(row, index))
  })
}
