import type { CSSProperties, PropType, VNode } from 'vue'
import type { ColItem } from '../composables/use-group-header'
import type {
  ColumnKey,
  DataTableSummaryRow,
  MainTableSummaryRef,
  SummaryCell,
  TableBaseColumn
} from '../interface'
import { pxfy } from 'seemly'
import { computed, defineComponent, h, inject, ref } from 'vue'
import { call, formatLength } from '../../../_utils'
import { makeContextmenuParams } from '../composables/use-table-events'
import { dataTableDataKey, dataTableEditKey, dataTableLayoutKey, dataTableThemeKey } from '../interface'
import { extractNumeric, getColKey, getSummaryCell, groupConditionalStyles, resolveConditionalStyle } from '../utils/index'
import { getNativeTitle, shouldShowNativeTitle } from './TableCell'

interface SummaryCellRenderInfo {
  cell: SummaryCell
  colIndex: number
  colSpan: number
  column: ColItem['column']
  fixed?: 'left' | 'right'
  key: ColumnKey
  rowSpan: number
}

/**
 * 将用户传入的单元格跨度限制在剩余行列范围内。
 *
 * @param span - 用户配置的跨度
 * @param maximum - 当前方向允许的最大跨度
 * @returns 可安全渲染的正整数跨度
 */
function normalizeSpan(span: number | undefined, maximum: number): number {
  if (span === undefined || !Number.isFinite(span))
    return 1
  return Math.min(maximum, Math.max(1, Math.floor(span)))
}

/**
 * 计算多行汇总的单元格布局，并处理跨行跨列占位。
 *
 * @param summaryRows - 规范化后的多行汇总数据
 * @param cols - 当前表格叶子列
 * @returns 每一行需要实际渲染的汇总单元格
 */
function createSummaryCellRows(
  summaryRows: DataTableSummaryRow[],
  cols: ColItem[]
): SummaryCellRenderInfo[][] {
  const occupiedCells = new Set<string>()
  return summaryRows.map((summaryRow, rowIndex) => {
    const cells: SummaryCellRenderInfo[] = []
    cols.forEach(({ column, fixed }, colIndex) => {
      if (occupiedCells.has(`${rowIndex}:${colIndex}`))
        return
      const key = getColKey(column)
      const cell = getSummaryCell(summaryRow.cells, column) || {}
      const colSpan = normalizeSpan(cell.colSpan, cols.length - colIndex)
      const rowSpan = normalizeSpan(cell.rowSpan, summaryRows.length - rowIndex)
      for (let rowOffset = 0; rowOffset < rowSpan; rowOffset++) {
        for (let colOffset = 0; colOffset < colSpan; colOffset++) {
          if (rowOffset || colOffset) {
            occupiedCells.add(`${rowIndex + rowOffset}:${colIndex + colOffset}`)
          }
        }
      }
      cells.push({ cell, colIndex, colSpan, column, fixed, key, rowSpan })
    })
    return cells
  })
}

export default defineComponent({
  name: 'DataTableSummary',
  props: {
    position: {
      type: String as PropType<'fixed-top' | 'fixed-bottom'>,
      required: true
    }
  },

  /**
   * 注入表格共享列宽、固定列位置和汇总数据。
   */
  setup(props) {
    const {
      props: dataTableProps,
      componentId,
      mergedClsPrefixRef
    } = inject(dataTableThemeKey)!
    const {
      colsRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      mergedTableLayoutRef,
      scrollXRef
    } = inject(dataTableLayoutKey)!
    const { summaryRowsRef } = inject(dataTableDataKey)!
    const { cancelEdit } = inject(dataTableEditKey)!
    const selfElRef = ref<HTMLElement | null>(null)

    /**
     * 获取用于同步横向滚动位置的汇总容器。
     *
     * @returns 汇总区根元素
     */
    function getScrollContainer(): HTMLElement | null {
      return selfElRef.value
    }

    const exposedMethods: MainTableSummaryRef = {
      getScrollContainer
    }

    return {
      cols: colsRef,
      componentId,
      fixedColumnLeftMap: fixedColumnLeftMapRef,
      fixedColumnRightMap: fixedColumnRightMapRef,
      mergedClsPrefix: mergedClsPrefixRef,
      mergedTableLayout: mergedTableLayoutRef,
      scrollX: scrollXRef,
      selfElRef,
      summaryRows: computed(() => props.position === 'fixed-top'
        ? summaryRowsRef.value.fixedTop
        : summaryRowsRef.value.fixedBottom),
      cancelEdit,
      onContextmenu: dataTableProps.onContextmenu,
      conditionalStyles: groupConditionalStyles(dataTableProps.conditionalStyles),
      ...exposedMethods
    }
  },

  /**
   * 渲染固定在表格顶部或底部的多行汇总区域。
   *
   * @returns 汇总区域节点
   */
  render(): VNode | null {
    const {
      cols,
      componentId,
      fixedColumnLeftMap,
      fixedColumnRightMap,
      mergedClsPrefix,
      summaryRows,
      onContextmenu,
      conditionalStyles
    } = this
    if (!summaryRows.length)
      return null
    const cellRows = createSummaryCellRows(summaryRows, cols)
    return (
      <div
        ref="selfElRef"
        class={[
          `${mergedClsPrefix}-data-table-base-table-summary`,
          `${mergedClsPrefix}-data-table-base-table-summary--${this.position.slice(6)}`
        ]}
        aria-label="表格汇总"
        onClick={this.cancelEdit}
      >
        <table
          class={`${mergedClsPrefix}-data-table-table`}
          style={{
            minWidth: '100%',
            tableLayout: this.mergedTableLayout,
            width: formatLength(this.scrollX)
          }}
        >
          <colgroup>
            {cols.map(col => (
              <col key={col.key} style={col.style} />
            ))}
          </colgroup>
          <tfoot
            data-n-id={componentId}
            class={`${mergedClsPrefix}-data-table-tfoot`}
          >
            {cellRows.map((cells, rowIndex) => (
              <tr
                key={`__n_fixed_summary__${rowIndex}`}
                style={summaryRows[rowIndex]?.style}
                class={[
                  `${mergedClsPrefix}-data-table-tr`,
                  `${mergedClsPrefix}-data-table-tr--summary`,
                  summaryRows[rowIndex]?.className
                ]}
              >
                {cells.map(
                  ({
                    cell,
                    colIndex,
                    colSpan,
                    column,
                    fixed,
                    key,
                    rowSpan
                  }) => {
                    const isLastCol = colIndex + colSpan === cols.length
                    const isLastRow = rowIndex + rowSpan === summaryRows.length
                    // summary 条件样式
                    const conditionalStyle = resolveConditionalStyle(
                      conditionalStyles.summary,
                      {
                        scope: 'summary',
                        column: column as TableBaseColumn,
                        columnKey: key,
                        // 响应式 getter：实时取汇总值
                        get value() {
                          return extractNumeric(cell.value)
                        }
                      }
                    )
                    return (
                      <td
                        key={key}
                        style={
                          [
                            {
                              textAlign: column.align || undefined,
                              width: pxfy(column.width)
                            },
                            {
                              left: pxfy(fixedColumnLeftMap[key]?.start),
                              right: pxfy(fixedColumnRightMap[key]?.start)
                            },
                            // 行级默认样式：backtround 等不继承的属性在此下沉到 td，
                            // 置于 cell.style 之前，确保 cell 单独配置的 style 始终最高优先
                            summaryRows[rowIndex]?.style,
                            conditionalStyle.style,
                            cell.style
                          ] as CSSProperties[]
                        }
                        colspan={colSpan}
                        rowspan={rowSpan}
                        data-col-key={key}
                        onContextmenu={
                          onContextmenu
                            ? (event) => {
                                this.cancelEdit()
                                call(
                                  onContextmenu,
                                  makeContextmenuParams('summary', event, {
                                    column: column as TableBaseColumn,
                                    columnKey: key,
                                    columnIndex: colIndex
                                  }, undefined, () => extractNumeric(cell.value))
                                )
                              }
                            : undefined
                        }
                        class={[
                          `${mergedClsPrefix}-data-table-td`,
                          `${mergedClsPrefix}-data-table-td--summary`,
                          cell.className,
                          fixed
                          && `${mergedClsPrefix}-data-table-td--fixed-${fixed}`,
                          column.align
                          && `${mergedClsPrefix}-data-table-td--${column.align}-align`,
                          isLastCol
                          && `${mergedClsPrefix}-data-table-td--last-col`,
                          isLastRow
                          && `${mergedClsPrefix}-data-table-td--last-row`,
                          conditionalStyle.className
                        ]}
                      >
                        {shouldShowNativeTitle(column as TableBaseColumn) ? (
                          <span
                            class={`${mergedClsPrefix}-data-table-td__ellipsis`}
                            title={getNativeTitle(cell.value)}
                            style={{ textOverflow: 'ellipsis' }}
                          >
                            {cell.value}
                          </span>
                        ) : (
                          cell.value
                        )}
                      </td>
                    )
                  }
                )}
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
    )
  }
})
