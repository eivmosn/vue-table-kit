export type DataTableRowCompare<T> = (left: T, right: T) => number
export type DataTableSortOrder = 'ascend' | 'descend'

export interface DataTableSortRule<T> {
  compare: DataTableRowCompare<T>
  order?: DataTableSortOrder
}

/**
 * 将单条或多条排序规则统一为只读数组。
 *
 * @param rules - 外部传入的排序规则
 * @returns 可顺序执行的排序规则数组
 */
function normalizeSortRules<T>(
  rules: DataTableSortRule<T> | readonly DataTableSortRule<T>[]
): readonly DataTableSortRule<T>[] {
  return Array.isArray(rules) ? rules : [rules as DataTableSortRule<T>]
}

/**
 * 按外部规则稳定排序行数据，不修改原数组。
 *
 * @param rows - 原始行数据
 * @param rules - 单条或多条排序规则，数组顺序即优先级
 * @returns 排序后的新数组
 */
export function sortDataTableRows<T>(
  rows: readonly T[],
  rules: DataTableSortRule<T> | readonly DataTableSortRule<T>[]
): T[] {
  const normalizedRules = normalizeSortRules(rules)
  if (normalizedRules.length === 0)
    return rows.slice()

  return rows
    .map((row, index) => ({ index, row }))
    .sort((left, right) => {
      for (const rule of normalizedRules) {
        const result = rule.compare(left.row, right.row)
        if (result !== 0 && !Number.isNaN(result))
          return rule.order === 'descend' ? -result : result
      }
      return left.index - right.index
    })
    .map(item => item.row)
}
