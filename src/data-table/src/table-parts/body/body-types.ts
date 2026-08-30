import type { CSSProperties, HTMLAttributes, VNode, VNodeChild } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
import type { RowData, RowKey, TmNode } from '../../interface'

/** 展开内容行渲染所需的上下文。 */
export interface ExpandedRowRenderContext {
  clsPrefix: string
  colCount: number
  bodyWidthPx?: string
  rowCount: number
  renderExpand: (row: RowData, rowIndex: number) => VNodeChild
  stickyExpandedRows: boolean
}

/** 普通正文行外壳渲染所需的参数。 */
export interface RowShellRenderOptions {
  clsPrefix: string
  rowInfo: Exclude<RowRenderInfo, { isExpandedRow: true }>
  displayedRowIndex: number
  rowCount: number
  cells: VNodeChild[]
  expanded: boolean
  rowClassName: string
  conditionalRowStyle: {
    className?: string
    style?: CSSProperties
  }
  rowProps?: HTMLAttributes
  rowEventProps?: HTMLAttributes
  dragProps?: HTMLAttributes
  virtualXRowHeight?: string
  striped: boolean
}

/** 行渲染函数的返回值，统一标记为 VNode 便于虚拟列表复用。 */
export type BodyRowVNode = VNode

/** 读取正文行的树节点数据。 */
export function getBodyRowData(rowInfo: RowShellRenderOptions['rowInfo']): {
  rowData: RowData
  rowKey: RowKey
  tmNode: TmNode
} {
  const { tmNode, key: rowKey } = rowInfo
  return {
    rowData: tmNode.rawNode,
    rowKey,
    tmNode: tmNode as TmNode
  }
}
