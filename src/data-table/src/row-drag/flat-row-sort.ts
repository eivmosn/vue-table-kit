import type { RowData } from '../interface'

export type FlatRowDropPlacement = 'after' | 'before'

/**
 * 按目标行前后位置重排普通表格数据。
 *
 * @param data - 当前完整表格数据
 * @param sourceRow - 被移动的来源行
 * @param targetRow - 接收投放的目标行
 * @param placement - 相对目标行的插入位置
 * @returns 重排后的新数组，无法定位行时返回 null
 */
export function moveFlatRow(
  data: RowData[],
  sourceRow: RowData,
  targetRow: RowData,
  placement: FlatRowDropPlacement
): RowData[] | null {
  const sourceIndex = data.indexOf(sourceRow)
  if (sourceIndex === -1 || sourceRow === targetRow)
    return null

  const nextData = [...data]
  nextData.splice(sourceIndex, 1)
  const targetIndex = nextData.indexOf(targetRow)
  if (targetIndex === -1)
    return null

  const insertIndex = placement === 'before' ? targetIndex : targetIndex + 1
  nextData.splice(insertIndex, 0, sourceRow)
  return nextData
}
