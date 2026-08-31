import type { RowData, TableIndexColumn } from '../interface'

/**
 * 从行数据中提取拖拽胶囊所需的简短名称。
 *
 * @param rowData - 当前行数据
 * @returns 可展示在胶囊中的名称
 */
function getRowDragLabel(rowData: RowData): string {
  if (typeof rowData.code === 'string' && rowData.code)
    return rowData.code
  const value = Object.values(rowData).find(
    item => typeof item === 'string' && item.length > 0
  )
  return typeof value === 'string' ? value : '当前行'
}

/**
 * 解析当前行最终展示的拖拽胶囊文案。
 *
 * @param column - 当前序号列配置
 * @param rowData - 当前行数据
 * @param rowIndex - 视觉可见行号（从 1 起），与序号单元格显示的数字一致
 * @returns 最终展示在胶囊中的完整文案
 */
export function resolveRowDragText(
  column: TableIndexColumn<RowData>,
  rowData: RowData,
  rowIndex: number
): string {
  const { draggableText } = column
  if (typeof draggableText === 'function')
    return draggableText(rowData, rowIndex)
  if (typeof draggableText === 'string')
    return draggableText
  return `移动：${getRowDragLabel(rowData)}`
}
