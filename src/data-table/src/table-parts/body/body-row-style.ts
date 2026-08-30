import type { CSSProperties } from 'vue'
import type { ConditionalStyleRule, RowData, TmNode } from '../../interface'
import { createRowClassName, resolveConditionalStyle } from '../../utils/index'

/** 行样式计算结果。 */
export interface BodyRowStyleResult {
  className: string
  conditionalStyle: { className?: string, style?: CSSProperties }
  striped: boolean
}

/**
 * 计算正文行的 class、条件样式和条纹状态。
 *
 * @param options - 行数据、索引及表格样式配置
 * @returns 行渲染所需的稳定样式结果
 */
export function resolveBodyRowStyle(options: {
  rowData: RowData
  rowIndex: number
  rowInfo: { isSummaryRow?: boolean, striped?: boolean }
  rowClassName?: string | ((row: RowData, index: number) => string)
  conditionalStyles: { row: ConditionalStyleRule[] | undefined }
  tmNode: TmNode
}): BodyRowStyleResult {
  const { rowData, rowIndex, rowInfo, rowClassName, conditionalStyles, tmNode } = options
  const isSummary = rowInfo.isSummaryRow === true
  return {
    className: isSummary
      ? ''
      : typeof rowClassName === 'string'
        ? rowClassName
        : createRowClassName(rowData, rowIndex, rowClassName),
    conditionalStyle: isSummary
      ? {}
      : resolveConditionalStyle(conditionalStyles.row, {
          scope: 'row',
          rowData,
          rowIndex,
          level: tmNode.level,
          isLeaf: tmNode.isLeaf
        }),
    striped: !isSummary && rowInfo.striped === true
  }
}
