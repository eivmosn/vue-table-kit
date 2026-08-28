import type { CSSProperties } from 'vue'
import type {
  ColumnKey,
  ConditionalStyleContext,
  ConditionalStyleRule,
  CreateRowClassName,
  InternalRowData,
  SummaryCell,
  SummaryRowData,
  TableBaseColumn,
  TableColumn,
  TableExpandColumn,
  TableIndexColumn,
  TableSelectionColumn,
  TmNode
} from './interface'
import type { TreeRowPath } from './row-drag/interface'
import { depx } from 'seemly'
import { formatLength } from '../../_utils'

export const SELECTION_COL_WIDTH = 40
export const EXPAND_COL_WIDTH = 40
export const INDEX_COL_WIDTH = 40
export const DEFAULT_RESIZABLE_COLUMN_MIN_WIDTH = 40

const DEEP_COLUMN_PATH_RE = /[.[\]]/
const COLUMN_PATH_PART_RE
  = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g
const ESCAPED_COLUMN_PATH_CHAR_RE = /\\(\\)?/g
const COLUMN_PATH_CACHE_LIMIT = 500
const columnPathCache = new Map<string, readonly string[]>()

/**
 * 将 Lodash 风格的字段路径解析为可复用片段。
 *
 * 只在列 key 确实包含点号或中括号时进入该路径；普通字段不会产生数组分配。
 */
function parseColumnPath(path: string): readonly string[] {
  const cached = columnPathCache.get(path)
  if (cached)
    return cached
  const parts: string[] = []
  if (path.startsWith('.'))
    parts.push('')
  path.replace(
    COLUMN_PATH_PART_RE,
    (match, number: string | undefined, quote: string | undefined, content: string | undefined) => {
      parts.push(
        quote
          ? (content ?? '').replace(ESCAPED_COLUMN_PATH_CHAR_RE, '$1')
          : (number ?? match)
      )
      return match
    }
  )
  if (columnPathCache.size >= COLUMN_PATH_CACHE_LIMIT)
    columnPathCache.clear()
  columnPathCache.set(path, parts)
  return parts
}

/**
 * 根据列 key 读取单元格值。
 *
 * 普通 key 直接读取；`user.name`、`items[0].price` 等深层路径只解析一次并缓存。
 * 如果行对象本身存在同名字段（例如 `row['user.name']`），优先读取直接字段，
 * 与此前 Lodash `get` 的行为保持一致。
 */
export function getColumnValue(
  row: InternalRowData | null | undefined,
  key: ColumnKey
): unknown {
  if (row == null)
    return undefined
  if (
    typeof key === 'number'
    || !DEEP_COLUMN_PATH_RE.test(key)
    || key in row
  ) {
    return row[key]
  }
  let value: unknown = row
  for (const part of parseColumnPath(key)) {
    if (value == null)
      return undefined
    value = (value as Record<string, unknown>)[part]
  }
  return value
}

/**
 * 从树节点向上回溯，生成从根节点到当前节点的索引路径。
 *
 * @param treeNode - 当前树节点
 * @returns 各层级索引组成的路径（根节点在首位）
 */
export function createTreeRowPath(treeNode: TmNode): TreeRowPath {
  const path: TreeRowPath = []
  let currentNode: TmNode | null = treeNode
  while (currentNode) {
    path.unshift(currentNode.index)
    currentNode = currentNode.parent as TmNode | null
  }
  return path
}

/**
 * 从单元格值中提取有效数字。
 *
 * - number 原样返回；
 * - string 去除千分位后提取所有数字（含负数/小数）：
 *   单个数字返回 number，多个数字返回 number[]，无法提取时返回原字符串；
 * - 其他类型（VNode/null/undefined）原样返回。
 *
 * @param value - 单元格或汇总值
 * @returns 提取出的数字（单个/数组）或原值
 */
export function extractNumeric(
  value: unknown
): number | number[] | string | unknown {
  if (typeof value === 'number')
    return value
  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '')
    const matches = cleaned.match(/-?\d+(?:\.\d+)?/g)
    if (matches && matches.length) {
      const numbers = matches.map(m => Number(m))
      return numbers.length === 1 ? numbers[0] : numbers
    }
  }
  return value
}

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
