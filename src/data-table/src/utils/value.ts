import type {
  ColumnKey,
  InternalRowData,
  TmNode
} from '../interface'
import type { TreeRowPath } from '../row-drag/interface'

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
