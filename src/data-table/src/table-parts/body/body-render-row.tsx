import type { HTMLAttributes } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
import type {
  BodyRowVNode,
  ExpandedRowRenderContext,
  RowShellRenderOptions
} from './body-types'
import { h, mergeProps } from 'vue'
import { getBodyRowData } from './body-types'

/**
 * 渲染树形数据的展开内容行。
 *
 * @param rowInfo - 当前展开行信息
 * @param displayedRowIndex - 当前显示行索引
 * @param context - 展开行所需的表格上下文
 * @returns 展开内容对应的表格行 VNode
 */
export function renderExpandedBodyRow(
  rowInfo: Extract<RowRenderInfo, { isExpandedRow: true }>,
  displayedRowIndex: number,
  context: ExpandedRowRenderContext
): BodyRowVNode {
  const {
    tmNode: { key, rawNode }
  } = rowInfo
  const { clsPrefix, colCount, rowCount, renderExpand, stickyExpandedRows } = context
  const content = renderExpand(rawNode, rowInfo.index)
  return (
    <tr
      class={`${clsPrefix}-data-table-tr ${clsPrefix}-data-table-tr--expanded`}
      key={`${key}__expand`}
      data-n-row-index={displayedRowIndex}
    >
      <td
        class={[
          `${clsPrefix}-data-table-td`,
          `${clsPrefix}-data-table-td--last-col`,
          stickyExpandedRows && `${clsPrefix}-data-table-td--expanded`,
          displayedRowIndex + 1 === rowCount
          && `${clsPrefix}-data-table-td--last-row`
        ]}
        colspan={colCount}
      >
        {stickyExpandedRows ? (
          <div
            class={`${clsPrefix}-data-table-expand`}
            style={{ width: context.bodyWidthPx }}
          >
            {content}
          </div>
        ) : (
          content
        )}
      </td>
    </tr>
  )
}

/**
 * 渲染普通正文行的 tr 外壳。
 *
 * @param options - 行样式、事件属性和单元格 VNode
 * @returns 普通正文行 VNode
 */
export function renderBodyRowShell(options: RowShellRenderOptions): BodyRowVNode {
  const {
    clsPrefix,
    rowInfo,
    displayedRowIndex,
    cells,
    expanded,
    rowClassName,
    conditionalRowStyle,
    rowProps,
    rowEventProps,
    dragProps,
    virtualXRowHeight,
    striped
  } = options
  const { rowKey } = getBodyRowData(rowInfo)
  const rowPropList = [rowProps, rowEventProps, dragProps].filter(
    Boolean
  ) as Array<Parameters<typeof mergeProps>[number]>
  const mergedRowProps
    = rowPropList.length > 1
      ? (mergeProps(...rowPropList) as HTMLAttributes)
      : ((rowPropList[0] || {}) as HTMLAttributes)
  return (
    <tr
      {...mergedRowProps}
      key={rowKey}
      data-n-row-index={displayedRowIndex}
      class={[
        `${clsPrefix}-data-table-tr`,
        'isSummaryRow' in rowInfo && `${clsPrefix}-data-table-tr--summary`,
        striped && `${clsPrefix}-data-table-tr--striped`,
        expanded && `${clsPrefix}-data-table-tr--expanded`,
        rowClassName,
        conditionalRowStyle.className,
        mergedRowProps.class
      ]}
      style={[
        mergedRowProps.style,
        conditionalRowStyle.style,
        virtualXRowHeight && { height: virtualXRowHeight }
      ]}
    >
      {cells}
    </tr>
  )
}
