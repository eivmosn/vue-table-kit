import type { RowData } from '../interface'
import type { TreeRowPath } from '../row-drag/interface'
import { moveTreeRow } from '../row-drag/tree-row-sort'

/**
 * 标准行操作纯函数集合。
 *
 * 所有函数均无副作用：输入原始数据，返回新的数据数组（不修改入参）。
 * - 扁平数据：按行索引操作。
 * - 树形数据：按节点路径（TreeRowPath）在同层级（兄弟节点间）移动。
 *
 * 返回 null 表示无法执行该操作（如已在首行仍上移）。
 */

/** 交换扁平数组两行位置。 */
function swapRows(data: RowData[], from: number, to: number): RowData[] | null {
  if (!(from >= 0 && from < data.length && to >= 0 && to < data.length))
    return null
  if (from === to)
    return null
  const next = [...data]
  const [row] = next.splice(from, 1)
  next.splice(to, 0, row)
  return next
}

/** 上移一行（与上一行交换）。 */
export function moveRowUp(
  data: RowData[],
  rowIndex: number
): RowData[] | null {
  if (rowIndex <= 0)
    return null
  return swapRows(data, rowIndex, rowIndex - 1)
}

/** 下移一行（与下一行交换）。 */
export function moveRowDown(
  data: RowData[],
  rowIndex: number
): RowData[] | null {
  if (rowIndex >= data.length - 1)
    return null
  return swapRows(data, rowIndex, rowIndex + 1)
}

/** 置顶（移动到数组开头）。 */
export function moveRowToTop(
  data: RowData[],
  rowIndex: number
): RowData[] | null {
  if (rowIndex <= 0)
    return null
  return swapRows(data, rowIndex, 0)
}

/** 置底（移动到数组末尾）。 */
export function moveRowToBottom(
  data: RowData[],
  rowIndex: number
): RowData[] | null {
  if (rowIndex >= data.length - 1)
    return null
  return swapRows(data, rowIndex, data.length - 1)
}

/** 在 rowIndex 前插入一行。 */
export function insertRowAbove(
  data: RowData[],
  rowIndex: number,
  newRow: RowData
): RowData[] {
  const next = [...data]
  next.splice(Math.max(0, rowIndex), 0, newRow)
  return next
}

/** 在 rowIndex 后插入一行。 */
export function insertRowBelow(
  data: RowData[],
  rowIndex: number,
  newRow: RowData
): RowData[] {
  const next = [...data]
  next.splice(Math.min(data.length, rowIndex + 1), 0, newRow)
  return next
}

// ---------------------------------------------------------------------------
// 树形数据操作：严格按同层级（兄弟节点间）移动/插入
// ---------------------------------------------------------------------------

/** 读取某路径节点的子节点数组。 */
function getChildrenRows(row: RowData, childrenKey: string): RowData[] {
  const children = row[childrenKey]
  return Array.isArray(children) ? children : []
}

/** 定位某路径节点所在层级的「父数组」。根节点返回顶层数组本身。 */
function getParentRows(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string
): RowData[] {
  let rows = data
  for (let level = 0; level < treePath.length - 1; level++) {
    const row = rows[treePath[level]]
    if (!row)
      return rows
    rows = getChildrenRows(row, childrenKey)
  }
  return rows
}

/** 树节点上移：与同层级前一个兄弟交换。 */
export function moveTreeNodeUp(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string
): RowData[] | null {
  const index = treePath[treePath.length - 1]
  if (index <= 0)
    return null
  const targetPath = [...treePath.slice(0, -1), index - 1]
  return moveTreeRow(data, treePath, targetPath, 'before', childrenKey)
}

/** 树节点下移：与同层级后一个兄弟交换。 */
export function moveTreeNodeDown(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string
): RowData[] | null {
  const parentRows = getParentRows(data, treePath, childrenKey)
  const index = treePath[treePath.length - 1]
  if (index >= parentRows.length - 1)
    return null
  const targetPath = [...treePath.slice(0, -1), index + 1]
  return moveTreeRow(data, treePath, targetPath, 'after', childrenKey)
}

/** 树节点置顶：移到同层级第一个。 */
export function moveTreeNodeToTop(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string
): RowData[] | null {
  const index = treePath[treePath.length - 1]
  if (index <= 0)
    return null
  const targetPath = [...treePath.slice(0, -1), 0]
  return moveTreeRow(data, treePath, targetPath, 'before', childrenKey)
}

/** 树节点置底：移到同层级最后一个。 */
export function moveTreeNodeToBottom(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string
): RowData[] | null {
  const parentRows = getParentRows(data, treePath, childrenKey)
  const index = treePath[treePath.length - 1]
  if (index >= parentRows.length - 1)
    return null
  const targetPath = [...treePath.slice(0, -1), parentRows.length - 1]
  return moveTreeRow(data, treePath, targetPath, 'after', childrenKey)
}

/** 树节点向上插入：在当前节点同层级前插入新节点。 */
export function insertTreeNodeAbove(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string,
  newRow: RowData
): RowData[] | null {
  return insertTreeNodeBeside(data, treePath, childrenKey, newRow, 'before')
}

/** 树节点向下插入：在当前节点同层级后插入新节点。 */
export function insertTreeNodeBelow(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string,
  newRow: RowData
): RowData[] | null {
  return insertTreeNodeBeside(data, treePath, childrenKey, newRow, 'after')
}

/**
 * 在当前节点同层级指定位置（前/后）插入新节点。
 *
 * 仅复制路径上的数组和父节点，不修改原数据。
 */
function insertTreeNodeBeside(
  data: RowData[],
  treePath: TreeRowPath,
  childrenKey: string,
  newRow: RowData,
  placement: 'before' | 'after'
): RowData[] | null {
  const index = treePath[treePath.length - 1]
  if (treePath.length === 0)
    return null

  // 根节点：直接操作顶层数组
  if (treePath.length === 1) {
    const next = [...data]
    next.splice(placement === 'before' ? index : index + 1, 0, newRow)
    return next
  }

  // 非根节点：递归定位父级，重建路径上的父节点
  const parentPath = treePath.slice(0, -1)
  const rebuild = (
    rows: RowData[],
    level: number
  ): RowData[] | null => {
    const parentIndex = parentPath[level]
    const parent = rows[parentIndex]
    if (!parent)
      return null
    const nextRows = [...rows]
    if (level === parentPath.length - 1) {
      const children = getChildrenRows(parent, childrenKey)
      const nextChildren = [...children]
      nextChildren.splice(
        placement === 'before' ? index : index + 1,
        0,
        newRow
      )
      nextRows[parentIndex] = { ...parent, [childrenKey]: nextChildren }
      return nextRows
    }
    const childRows = getChildrenRows(parent, childrenKey)
    const nextChildRows = rebuild(childRows, level + 1)
    if (!nextChildRows)
      return null
    nextRows[parentIndex] = { ...parent, [childrenKey]: nextChildRows }
    return nextRows
  }
  return rebuild(data, 0)
}
