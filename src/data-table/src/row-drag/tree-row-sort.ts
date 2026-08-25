import type { RowData } from '../interface'
import type { RowDropPlacement, TreeRowPath } from './interface'

interface RemoveTreeRowResult {
  data: RowData[]
  row: RowData
}

/**
 * 判断一个路径是否为另一路径的前缀。
 *
 * @param prefix - 可能作为前缀的节点路径
 * @param path - 需要检查的完整节点路径
 * @returns prefix 是否完整匹配 path 的起始部分
 */
function isPathPrefix(prefix: TreeRowPath, path: TreeRowPath): boolean {
  return (
    prefix.length <= path.length
    && prefix.every((index, level) => path[level] === index)
  )
}

/**
 * 获取行数据指定字段中的有效子节点数组。
 *
 * @param row - 当前行数据
 * @param childrenKey - 子节点字段名
 * @returns 当前行的子节点数组
 */
function getChildren(row: RowData, childrenKey: string): RowData[] {
  const children = row[childrenKey]
  return Array.isArray(children) ? children : []
}

/**
 * 从指定路径移除节点，仅复制路径上的数组和父节点。
 *
 * @param rows - 当前层级数据
 * @param path - 来源节点完整路径
 * @param childrenKey - 子节点字段名
 * @param level - 当前递归处理的路径层级
 * @returns 移除结果，路径无效时返回 null
 */
function removeTreeRowAtPath(
  rows: RowData[],
  path: TreeRowPath,
  childrenKey: string,
  level = 0
): RemoveTreeRowResult | null {
  const rowIndex = path[level]
  const row = rows[rowIndex]
  if (!row)
    return null

  const nextRows = [...rows]
  if (level === path.length - 1) {
    nextRows.splice(rowIndex, 1)
    return { data: nextRows, row }
  }

  const childResult = removeTreeRowAtPath(
    getChildren(row, childrenKey),
    path,
    childrenKey,
    level + 1
  )
  if (!childResult)
    return null

  nextRows[rowIndex] = {
    ...row,
    [childrenKey]: childResult.data
  }
  return { data: nextRows, row: childResult.row }
}

/**
 * 来源节点移除后，修正可能发生左移的目标节点路径。
 *
 * @param sourcePath - 来源节点原始路径
 * @param targetPath - 目标节点原始路径
 * @returns 移除来源节点后的目标路径
 */
function resolveTargetPathAfterRemoval(
  sourcePath: TreeRowPath,
  targetPath: TreeRowPath
): TreeRowPath {
  const nextTargetPath = [...targetPath]
  const sourceParentPath = sourcePath.slice(0, -1)
  const sourceLevel = sourceParentPath.length
  if (
    isPathPrefix(sourceParentPath, targetPath)
    && targetPath.length > sourceLevel
    && sourcePath[sourceLevel] < targetPath[sourceLevel]
  ) {
    nextTargetPath[sourceLevel] -= 1
  }
  return nextTargetPath
}

/**
 * 在目标节点前后插入来源节点，仅复制目标路径上的数据。
 *
 * @param rows - 当前层级数据
 * @param targetPath - 移除来源节点后的目标路径
 * @param sourceRow - 需要插入的完整来源节点
 * @param placement - 目标节点前后位置
 * @param childrenKey - 子节点字段名
 * @param level - 当前递归处理的路径层级
 * @returns 插入后的新数组，目标路径无效时返回 null
 */
function insertTreeRowBeside(
  rows: RowData[],
  targetPath: TreeRowPath,
  sourceRow: RowData,
  placement: 'after' | 'before',
  childrenKey: string,
  level = 0
): RowData[] | null {
  const targetIndex = targetPath[level]
  const targetRow = rows[targetIndex]
  if (!targetRow)
    return null

  const nextRows = [...rows]
  if (level === targetPath.length - 1) {
    nextRows.splice(
      placement === 'before' ? targetIndex : targetIndex + 1,
      0,
      sourceRow
    )
    return nextRows
  }

  const nextChildren = insertTreeRowBeside(
    getChildren(targetRow, childrenKey),
    targetPath,
    sourceRow,
    placement,
    childrenKey,
    level + 1
  )
  if (!nextChildren)
    return null

  nextRows[targetIndex] = {
    ...targetRow,
    [childrenKey]: nextChildren
  }
  return nextRows
}

/**
 * 将来源节点追加为目标节点的最后一个子节点。
 *
 * @param rows - 当前层级数据
 * @param targetPath - 移除来源节点后的目标路径
 * @param sourceRow - 需要插入的完整来源节点
 * @param childrenKey - 子节点字段名
 * @param level - 当前递归处理的路径层级
 * @returns 插入后的新数组，目标路径无效时返回 null
 */
function insertTreeRowInside(
  rows: RowData[],
  targetPath: TreeRowPath,
  sourceRow: RowData,
  childrenKey: string,
  level = 0
): RowData[] | null {
  const targetIndex = targetPath[level]
  const targetRow = rows[targetIndex]
  if (!targetRow)
    return null

  const nextRows = [...rows]
  if (level === targetPath.length - 1) {
    nextRows[targetIndex] = {
      ...targetRow,
      [childrenKey]: [...getChildren(targetRow, childrenKey), sourceRow]
    }
    return nextRows
  }

  const nextChildren = insertTreeRowInside(
    getChildren(targetRow, childrenKey),
    targetPath,
    sourceRow,
    childrenKey,
    level + 1
  )
  if (!nextChildren)
    return null

  nextRows[targetIndex] = {
    ...targetRow,
    [childrenKey]: nextChildren
  }
  return nextRows
}

/**
 * 判断树节点路径是否允许执行移动。
 *
 * @param sourcePath - 来源节点路径
 * @param targetPath - 目标节点路径
 * @returns 是否不会投放到自身或自身后代
 */
export function canMoveTreeRow(
  sourcePath: TreeRowPath,
  targetPath: TreeRowPath
): boolean {
  return (
    sourcePath.length > 0
    && targetPath.length > 0
    && !isPathPrefix(sourcePath, targetPath)
  )
}

/**
 * 按数据路径移动任意树节点，并保留来源节点的完整子树。
 *
 * @param data - 当前完整树形数据
 * @param sourcePath - 来源节点在原始数据中的路径
 * @param targetPath - 目标节点在原始数据中的路径
 * @param placement - 相对目标节点的投放位置
 * @param childrenKey - 子节点字段名
 * @returns 重排后的新树，投放非法或路径无效时返回 null
 */
export function moveTreeRow(
  data: RowData[],
  sourcePath: TreeRowPath,
  targetPath: TreeRowPath,
  placement: RowDropPlacement,
  childrenKey: string
): RowData[] | null {
  if (!canMoveTreeRow(sourcePath, targetPath))
    return null

  const removeResult = removeTreeRowAtPath(data, sourcePath, childrenKey)
  if (!removeResult)
    return null

  const nextTargetPath = resolveTargetPathAfterRemoval(sourcePath, targetPath)
  return placement === 'inside'
    ? insertTreeRowInside(
        removeResult.data,
        nextTargetPath,
        removeResult.row,
        childrenKey
      )
    : insertTreeRowBeside(
        removeResult.data,
        nextTargetPath,
        removeResult.row,
        placement,
        childrenKey
      )
}
