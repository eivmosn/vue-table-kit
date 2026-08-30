import type { VNode, VNodeChild } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
import type { ColItem } from '../../composables/use-group-header'
import { Fragment, h } from 'vue'
import { formatLength } from '../../../../_utils'
import TableHeader from '../TableHeader'

/** 普通表格渲染参数。 */
export interface BodyTableOptions {
  clsPrefix: string
  cols: readonly ColItem[]
  componentId: string
  tableLayout: 'auto' | 'fixed'
  scrollX: string | number | undefined
  renderHeader: boolean
  empty: boolean
  xScrollable: boolean
  handleMouseleave: () => void
  handleMouseover: (event: MouseEvent) => void
  renderRow: (options: {
    rowInfo: RowRenderInfo
    displayedRowIndex: number
    isVirtual: boolean
    isVirtualX: boolean
    startColIndex: number
    endColIndex: number
  }) => VNode
  displayedData: RowRenderInfo[]
  createEmptyNode: () => VNode
}

/**
 * 渲染非虚拟化表格主体。
 *
 * @param options - 表格列、行渲染器和滚动配置
 * @returns 普通表格 VNode
 */
export function renderBodyTable(options: BodyTableOptions): VNodeChild {
  const {
    clsPrefix,
    cols,
    componentId,
    tableLayout,
    scrollX,
    renderHeader,
    empty,
    xScrollable,
    handleMouseleave,
    handleMouseover,
    renderRow,
    displayedData,
    createEmptyNode
  } = options
  return (
    <>
      <table
        class={`${clsPrefix}-data-table-table`}
        onMouseleave={handleMouseleave}
        onMouseover={handleMouseover}
        style={{
          minWidth: '100%',
          tableLayout,
          width: formatLength(scrollX)
        }}
      >
        <colgroup>
          {cols.map(col => (
            <col key={col.key} style={col.style}></col>
          ))}
        </colgroup>
        {renderHeader ? <TableHeader discrete={false} /> : null}
        {!empty ? (
          <tbody
            data-n-id={componentId}
            class={`${clsPrefix}-data-table-tbody`}
          >
            {displayedData.map((rowInfo, displayedRowIndex) => renderRow({
              rowInfo,
              displayedRowIndex,
              isVirtual: false,
              isVirtualX: false,
              startColIndex: -1,
              endColIndex: -1
            }))}
          </tbody>
        ) : null}
      </table>
      {empty && xScrollable ? createEmptyNode() : null}
    </>
  )
}
