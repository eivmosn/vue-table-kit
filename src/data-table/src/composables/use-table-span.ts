import type { ComputedRef, Ref } from 'vue'
import type { CellSpanSize, TableSpanLayout } from '../layouts/span-layout'
import type { BodyDataInfo, RowRenderInfo } from './use-body-data'
import type { ColItem } from './use-group-header'
import { computed } from 'vue'
import { createTableSpanLayout } from '../layouts/span-layout'
import { getSummaryCell } from '../utils/index'

/**
 * 判断当前渲染行是否为展开内容占位行。
 *
 * @param row - 当前正文渲染行
 * @returns 是否为展开内容行
 */
function isExpandedRow(
  row: RowRenderInfo
): row is Extract<RowRenderInfo, { isExpandedRow: true }> {
  return 'isExpandedRow' in row
}

/**
 * 判断当前渲染行是否为总结行。
 *
 * @param row - 当前正文渲染行
 * @returns 是否为总结行
 */
function isSummaryRow(
  row: RowRenderInfo
): row is Extract<RowRenderInfo, { isSummaryRow: true }> {
  return 'isSummaryRow' in row
}

/**
 * 获取普通数据行中声明了合并回调的叶子列索引。
 *
 * @param cols - 当前表格全部叶子列
 * @returns 需要执行合并回调的稀疏列索引
 */
function getDataSpanColumnIndexes(cols: readonly ColItem[]): number[] {
  return cols.flatMap(({ column, index }) => {
    if (column.type !== undefined)
      return []
    return column.rowSpan || column.colSpan ? [index] : []
  })
}

/**
 * 获取总结行中实际声明了合并信息的列索引。
 *
 * @param row - 当前总结行
 * @param cols - 当前表格全部叶子列
 * @returns 当前总结行需要解析的稀疏列索引
 */
function getSummarySpanColumnIndexes(
  row: Extract<RowRenderInfo, { isSummaryRow: true }>,
  cols: readonly ColItem[]
): number[] {
  return cols.flatMap(({ index, column }) => {
    const cell = getSummaryCell(row.tmNode.rawNode, column)
    return cell?.rowSpan || cell?.colSpan ? [index] : []
  })
}

/**
 * 读取当前正文单元格的行列合并数量。
 *
 * @param row - 当前正文渲染行
 * @param column - 当前叶子列布局
 * @returns 用户配置或总结数据声明的合并数量
 */
function resolveCellSpan(
  row: RowRenderInfo,
  column: ColItem
): CellSpanSize | undefined {
  if (isExpandedRow(row))
    return undefined
  if (isSummaryRow(row)) {
    const cell = getSummaryCell(row.tmNode.rawNode, column.column)
    return cell ? { colSpan: cell.colSpan, rowSpan: cell.rowSpan } : undefined
  }
  if (column.column.type !== undefined)
    return undefined
  return {
    colSpan: column.column.colSpan?.(row.tmNode.rawNode, row.index),
    rowSpan: column.column.rowSpan?.(row.tmNode.rawNode, row.index)
  }
}

/**
 * 将正文行列响应式数据接入无副作用的合并布局核心。
 *
 * @param bodyDataRef - 已完成树形展开和总结行整理的正文数据
 * @param colsRef - 已解析固定方向与宽度的叶子列
 * @returns 仅在行列依赖变化时重建的合并布局
 */
export function useTableSpanLayout(
  bodyDataRef: Ref<BodyDataInfo>,
  colsRef: Ref<ColItem[]>
): ComputedRef<TableSpanLayout> {
  return computed(() => {
    const rows = bodyDataRef.value.displayedData
    const cols = colsRef.value
    const dataSpanColumnIndexes = getDataSpanColumnIndexes(cols)
    const firstRow = rows[0]
    const lastRow = rows[rows.length - 1]
    const hasSummarySpan
      = (firstRow !== undefined
        && isSummaryRow(firstRow)
        && getSummarySpanColumnIndexes(firstRow, cols).length > 0)
      || (lastRow !== undefined
        && lastRow !== firstRow
        && isSummaryRow(lastRow)
        && getSummarySpanColumnIndexes(lastRow, cols).length > 0)
    const layoutRows
      = dataSpanColumnIndexes.length || hasSummarySpan ? rows : []
    return createTableSpanLayout({
      columns: cols,
      rows: layoutRows,
      getCandidateColumnIndexes(row) {
        if (isExpandedRow(row))
          return []
        return isSummaryRow(row)
          ? getSummarySpanColumnIndexes(row, cols)
          : dataSpanColumnIndexes
      },
      getColumnPane(column) {
        return column.fixed || 'center'
      },
      getRowGroup(row) {
        if (isExpandedRow(row))
          return `expanded:${String(row.key)}`
        return isSummaryRow(row) ? 'summary' : 'data'
      },
      getSpan(row, _rowIndex, column) {
        return resolveCellSpan(row, column)
      }
    })
  })
}
