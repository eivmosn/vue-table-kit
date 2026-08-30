import type { CSSProperties } from 'vue'
import type {
  ConditionalStyleContext,
  ConditionalStyleRule,
  CreateRowClassName,
  InternalRowData
} from '../interface'

export function createRowClassName(
  row: InternalRowData,
  index: number,
  rowClassName?: string | CreateRowClassName
): string {
  if (typeof rowClassName === 'function')
    return rowClassName(row, index)
  return rowClassName || ''
}

/**
 * 纯函数：根据条件样式规则集匹配当前上下文，返回应应用的 className 与 style。
 *
 * 所有 scope + columnKey + match 均命中的规则会被合并：
 * style 浅合并（后者覆盖前者），className 以空格拼接。
 *
 * @param rules - 条件样式规则数组
 * @param context - 当前行列/汇总上下文
 * @returns 合并后的样式（无命中时为空对象且无 className）
 */
export function resolveConditionalStyle(
  rules: readonly ConditionalStyleRule[] | undefined,
  context: ConditionalStyleContext
): { className?: string, style?: CSSProperties } {
  if (!rules || !rules.length)
    return {}
  const classNames: string[] = []
  let style: CSSProperties | undefined
  for (const rule of rules) {
    if (rule.scope !== context.scope)
      continue
    if (rule.columnKey !== undefined && rule.columnKey !== context.columnKey)
      continue
    if (!rule.match(context))
      continue
    if (rule.className)
      classNames.push(rule.className)
    if (rule.style)
      style = { ...style, ...rule.style }
  }
  const result: { className?: string, style?: CSSProperties } = {}
  if (classNames.length)
    result.className = classNames.join(' ')
  if (style)
    result.style = style
  return result
}

/**
 * 纯函数：按 scope 预分组条件样式规则，减少渲染时的遍历次数。
 *
 * @param rules - 条件样式规则数组
 * @returns 按 scope 分组的规则（row/cell/summary 三组）
 */
export function groupConditionalStyles(
  rules: readonly ConditionalStyleRule[] | undefined
): {
  row: ConditionalStyleRule[]
  cell: ConditionalStyleRule[]
  summary: ConditionalStyleRule[]
} {
  const grouped = { row: [] as ConditionalStyleRule[], cell: [] as ConditionalStyleRule[], summary: [] as ConditionalStyleRule[] }
  if (!rules)
    return grouped
  for (const rule of rules) {
    grouped[rule.scope].push(rule)
  }
  return grouped
}
