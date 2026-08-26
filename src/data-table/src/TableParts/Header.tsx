import type { PropType, VNodeChild } from 'vue'
import type { ColItem, RowItem } from '../composables/use-group-header'
import type { ColumnResizePreview } from '../HeaderButton/ResizeButton'
import type {
  ColumnKey,
  TableBaseColumn,
  TableColumnGroup,
  TableExpandColumn,
  TableIndexColumn
} from '../interface'
import type { VirtualListInst } from '../virtualization/vueuc-adapter'
import { pxfy } from 'seemly'
import { defineComponent, Fragment, h, inject, ref } from 'vue'
import { call, formatLength } from '../../../_utils'
import { Checkbox } from '../../../checkbox'
import { Ellipsis } from '../../../ellipsis'
import { makeContextmenuParams } from '../composables/use-table-events'
import ResizeButton from '../HeaderButton/ResizeButton'
import { dataTableInjectionKey } from '../interface'
import {
  clampValueFollowCSSRules,
  DEFAULT_RESIZABLE_COLUMN_MIN_WIDTH,
  getColKey,
  isColumnResizable
} from '../utils'
import { VVirtualList } from '../virtualization/vueuc-adapter'
import { getNativeTitle, shouldShowNativeTitle } from './Cell'

function renderTitle(
  column:
    TableExpandColumn | TableIndexColumn | TableBaseColumn | TableColumnGroup
): VNodeChild {
  return typeof column.title === 'function'
    ? column.title(column as never)
    : column.title
}

const VirtualListItemWrapper = defineComponent({
  props: {
    clsPrefix: {
      type: String,
      required: true
    },
    id: {
      type: String,
      required: true
    },
    cols: {
      type: Array as PropType<ColItem[]>,
      required: true
    },
    width: String
  },
  render() {
    const { clsPrefix, id, cols, width } = this
    return (
      <table
        style={{ tableLayout: 'fixed', width }}
        class={`${clsPrefix}-data-table-table`}
      >
        <colgroup>
          {cols.map(col => (
            <col key={col.key} style={col.style}></col>
          ))}
        </colgroup>
        <thead data-n-id={id} class={`${clsPrefix}-data-table-thead`}>
          {this.$slots.default?.()}
        </thead>
      </table>
    )
  }
})

export default defineComponent({
  name: 'DataTableHeader',
  props: {
    discrete: {
      type: Boolean,
      default: true
    }
  },
  setup() {
    const {
      props: dataTableProps,
      mergedClsPrefixRef,
      mergedThemeRef,
      scrollXRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      mergedCurrentPageRef,
      allRowsCheckedRef,
      someRowsCheckedRef,
      rowsRef,
      colsRef,
      virtualColumnLayoutRef,
      componentId,
      mergedTableLayoutRef,
      headerCheckboxDisabledRef,
      virtualScrollHeaderRef,
      headerHeightRef,
      onUnstableColumnResize,
      doUpdateResizableWidth,
      handleTableHeaderScroll,
      doUncheckAll,
      doCheckAll,
      cancelEdit,
      showLineKeysSetRef
    } = inject(dataTableInjectionKey)!
    const virtualListRef = ref<VirtualListInst | null>()
    const cellElsRef = ref<Record<ColumnKey, HTMLTableCellElement>>({})
    function getCellActualWidth(key: ColumnKey): number | undefined {
      const element = cellElsRef.value[key]
      return element?.getBoundingClientRect().width
    }
    function handleCheckboxUpdateChecked(): void {
      if (allRowsCheckedRef.value) {
        doUncheckAll()
      }
      else {
        doCheckAll()
      }
    }
    interface ColumnResizeStartState {
      actualTableWidth: number
      otherColumnsLayoutWidth: number
      startActualWidth: number
      startLayoutWidth: number
      /**
       * 当前列从起始位置开始所能使用的最大视觉宽度。
       *
       * 列宽拖拽不能把列的右边界推到表格边界之外；该值在拖拽开始时
       * 由表格右边界与当前单元格左边界的距离确定。
       */
      maxActualWidth: number
    }
    const resizeStartStateMap = new Map<ColumnKey, ColumnResizeStartState>()

    /**
     * 将指示线对应的视觉宽度反算为 colgroup 中需要保存的布局宽度。
     *
     * 当列宽总和小于表格容器时，`min-width: 100%` 会让浏览器按比例
     * 拉伸所有列，不能直接把视觉宽度作为 `<col>` 宽度保存。
     */
    function resolveResizeWidths(
      state: ColumnResizeStartState,
      desiredActualWidth: number,
      column: TableBaseColumn
    ): { actualWidth: number, layoutWidth: number } {
      const { actualTableWidth, otherColumnsLayoutWidth } = state
      const minWidth
        = column.minWidth ?? DEFAULT_RESIZABLE_COLUMN_MIN_WIDTH
      const limitedByColumn = clampValueFollowCSSRules(
        desiredActualWidth,
        minWidth,
        column.maxWidth
      )
      // 除列自身的 min/max 外，表格右边界也是拖拽时的硬上限。不要使用
      // 布局宽度剩余值作为上限，因为表格可能通过 min-width: 100% 被拉伸，
      // 否则会在列尚未到达右边界时提前截断拖拽范围。
      const tableBoundedWidth = Number.isFinite(state.maxActualWidth)
        ? Math.max(0, state.maxActualWidth)
        : Number.POSITIVE_INFINITY
      const limitedActualWidth = Math.max(
        0,
        Math.min(limitedByColumn, tableBoundedWidth)
      )
      let layoutWidth: number

      if (
        limitedActualWidth >= actualTableWidth
        || limitedActualWidth + otherColumnsLayoutWidth >= actualTableWidth
      ) {
        layoutWidth = limitedActualWidth
      }
      else {
        layoutWidth
          = limitedActualWidth * otherColumnsLayoutWidth
            / Math.max(1, actualTableWidth - limitedActualWidth)
      }

      const layoutTableWidth = otherColumnsLayoutWidth + layoutWidth
      const actualWidth
        = layoutTableWidth < actualTableWidth && layoutTableWidth > 0
          ? actualTableWidth * layoutWidth / layoutTableWidth
          : layoutWidth
      return { actualWidth, layoutWidth }
    }

    /**
     * 计算当前拖拽位移对应的受限列宽。
     *
     * @param column - 当前调整宽度的列
     * @param displacementX - 相对拖拽起点的横向位移
     * @returns 受最小和最大列宽约束后的预览信息
     */
    function getColumnResizePreview(
      column: TableBaseColumn,
      displacementX: number
    ): ColumnResizePreview | undefined {
      const state = resizeStartStateMap.get(column.key)
      if (!state)
        return undefined

      const { actualWidth, layoutWidth } = resolveResizeWidths(
        state,
        state.startActualWidth + displacementX,
        column
      )
      return {
        displacementX: actualWidth - state.startActualWidth,
        width: actualWidth,
        layoutWidth
      }
    }

    /**
     * 记录拖拽开始宽度并创建初始预览。
     *
     * @param column - 当前调整宽度的列
     * @returns 当前列的初始宽度预览
     */
    function handleColumnResizeStart(
      column: TableBaseColumn
    ): ColumnResizePreview | undefined {
      const element = cellElsRef.value[column.key]
      const startActualWidth = element?.getBoundingClientRect().width
      const tableElement = element?.closest('table')
      const actualTableWidth = tableElement?.getBoundingClientRect().width
      const startLayoutWidth = colsRef.value.find(
        col => col.key === column.key
      )?.width
      const tableRect = tableElement?.getBoundingClientRect()
      const scrollContainer = tableElement?.closest(
        `.${mergedClsPrefixRef.value}-data-table-base-table-header, .${mergedClsPrefixRef.value}-data-table-base-table-body`
      )
      const scrollContainerRect = scrollContainer?.getBoundingClientRect()
      const cellRect = element?.getBoundingClientRect()
      if (
        startActualWidth === undefined
        || actualTableWidth === undefined
        || startLayoutWidth === undefined
        || tableRect === undefined
        || cellRect === undefined
      ) {
        return undefined
      }
      const totalLayoutWidth = colsRef.value.reduce(
        (total, col) => total + col.width,
        0
      )
      resizeStartStateMap.set(column.key, {
        actualTableWidth,
        otherColumnsLayoutWidth: totalLayoutWidth - startLayoutWidth,
        startActualWidth,
        startLayoutWidth,
        // clientWidth 不包含滚动条宽度，使用它得到小屏/横向滚动时
        // 真正可视的表格右边界，而不是内部滚动内容的宽度。
        maxActualWidth: scrollContainerRect
          ? Math.max(
              0,
              scrollContainerRect.left
                + (scrollContainer?.clientWidth ?? 0)
                - cellRect.left
            )
          : Math.max(0, tableRect.right - cellRect.left)
      })
      return {
        displacementX: 0,
        width: startActualWidth,
        layoutWidth: startLayoutWidth
      }
    }

    /**
     * 计算拖拽中的列宽预览，不修改实际列宽。
     *
     * @param column - 当前调整宽度的列
     * @param displacementX - 相对拖拽起点的横向位移
     * @returns 当前受限后的列宽预览
     */
    function handleColumnResizePreview(
      column: TableBaseColumn,
      displacementX: number
    ): ColumnResizePreview | undefined {
      return getColumnResizePreview(column, displacementX)
    }

    /**
     * 在鼠标松开时提交最终列宽。
     *
     * @param column - 当前调整宽度的列
     * @param displacementX - 相对拖拽起点的最终横向位移
     */
    function handleColumnResizeEnd(
      column: TableBaseColumn,
      displacementX: number,
      fixed: 'left' | 'right' | false
    ): void {
      const state = resizeStartStateMap.get(column.key)
      const preview = getColumnResizePreview(column, displacementX)
      if (!state || !preview)
        return

      const widthAfterResize = state.startActualWidth + displacementX
      onUnstableColumnResize(
        widthAfterResize,
        preview.width,
        column,
        getCellActualWidth
      )
      doUpdateResizableWidth(column, preview.layoutWidth, fixed)
      resizeStartStateMap.delete(column.key)
    }
    return {
      cellElsRef,
      componentId,
      mergedClsPrefix: mergedClsPrefixRef,
      mergedTheme: mergedThemeRef,
      scrollX: scrollXRef,
      fixedColumnLeftMap: fixedColumnLeftMapRef,
      fixedColumnRightMap: fixedColumnRightMapRef,
      currentPage: mergedCurrentPageRef,
      allRowsChecked: allRowsCheckedRef,
      someRowsChecked: someRowsCheckedRef,
      rows: rowsRef,
      cols: colsRef,
      virtualColumnLayout: virtualColumnLayoutRef,
      mergedTableLayout: mergedTableLayoutRef,
      headerCheckboxDisabled: headerCheckboxDisabledRef,
      headerHeight: headerHeightRef,
      virtualScrollHeader: virtualScrollHeaderRef,
      virtualListRef,
      handleCheckboxUpdateChecked,
      handleTableHeaderScroll,
      handleColumnResizeStart,
      handleColumnResizePreview,
      handleColumnResizeEnd,
      cancelEdit,
      showLineKeysSetRef,
      onContextmenu: dataTableProps.onContextmenu
    }
  },
  render() {
    const {
      cellElsRef,
      mergedClsPrefix,
      mergedTheme,
      fixedColumnLeftMap,
      fixedColumnRightMap,
      currentPage,
      allRowsChecked,
      someRowsChecked,
      rows,
      cols,
      componentId,
      discrete,
      mergedTableLayout,
      headerCheckboxDisabled,
      virtualScrollHeader,
      handleCheckboxUpdateChecked,
      handleColumnResizeStart,
      handleColumnResizePreview,
      handleColumnResizeEnd,
      cancelEdit,
      showLineKeysSetRef,
      onContextmenu
    } = this
    let hasEllipsis = false

    const renderRow = (
      row: RowItem[],
      getLeft: ((index: number) => number) | null,
      headerHeightPx: string | undefined
    ) =>
      row.map(({ column, colIndex, colSpan, rowSpan, fixed, isLast }) => {
        const key = getColKey(column)
        const { ellipsis } = column
        if (!hasEllipsis && ellipsis)
          hasEllipsis = true

        /**
         * 渲染当前列独立于表头内容的列宽拖拽手柄。
         *
         * @returns 当前列的拖拽手柄节点
         */
        function renderResizeButton(): VNodeChild {
          if (!isColumnResizable(column, fixed || false, showLineKeysSetRef))
            return null
          return (
            <ResizeButton
              onResizeStart={() => {
                // 开始调整列宽时取消当前编辑
                cancelEdit()
                return handleColumnResizeStart(column as TableBaseColumn)
              }}
              onResize={(displacementX) => {
                return handleColumnResizePreview(
                  column as TableBaseColumn,
                  displacementX
                )
              }}
              onResizeEnd={(displacementX) => {
                handleColumnResizeEnd(
                  column as TableBaseColumn,
                  displacementX,
                  fixed || false
                )
              }}
            />
          )
        }

        const createColumnVNode = (): VNodeChild => {
          if (column.type === 'selection') {
            return column.multiple !== false ? (
              <>
                <Checkbox
                  theme={mergedTheme.peers.Checkbox}
                  key={currentPage}
                  privateInsideTable
                  checked={allRowsChecked}
                  indeterminate={someRowsChecked}
                  disabled={headerCheckboxDisabled}
                  onUpdateChecked={handleCheckboxUpdateChecked}
                />
              </>
            ) : null
          }
          if (column.renderHeader) {
            return (
              <>
                {column.renderHeader(column as never)}
                {renderResizeButton()}
              </>
            )
          }
          return (
            <>
              <div class={`${mergedClsPrefix}-data-table-th__title-wrapper`}>
                <div class={`${mergedClsPrefix}-data-table-th__title`}>
                  {shouldShowNativeTitle(column as TableBaseColumn) ? (
                    <div
                      class={`${mergedClsPrefix}-data-table-th__ellipsis`}
                      title={getNativeTitle(renderTitle(column))}
                    >
                      {renderTitle(column)}
                    </div>
                  ) : ellipsis === true || (ellipsis && !ellipsis.tooltip) ? (
                    <div class={`${mergedClsPrefix}-data-table-th__ellipsis`}>
                      {renderTitle(column)}
                    </div>
                  ) : ellipsis && typeof ellipsis === 'object' ? (
                    <Ellipsis
                      {...ellipsis}
                    >
                      {{
                        default: () => renderTitle(column)
                      }}
                    </Ellipsis>
                  ) : (
                    renderTitle(column)
                  )}
                </div>
              </div>
              {renderResizeButton()}
            </>
          )
        }
        const leftFixed = key in fixedColumnLeftMap
        const rightFixed = key in fixedColumnRightMap
        const CellComponent = (getLeft && !fixed ? 'div' : 'th') as 'th'
        return (
          <CellComponent
            ref={el => (cellElsRef[key] = el as HTMLTableCellElement)}
            key={key}
            style={[
              getLeft && !fixed
                ? {
                    position: 'absolute',
                    left: pxfy(getLeft(colIndex)),
                    top: 0,
                    bottom: 0
                  }
                : {
                    left: pxfy(fixedColumnLeftMap[key]?.start),
                    right: pxfy(fixedColumnRightMap[key]?.start)
                  },
              {
                width:
                  colSpan === 1
                    ? getLeft
                      ? pxfy(cols[colIndex]?.width)
                      : cols[colIndex]?.style.width
                    : undefined,
                textAlign: column.titleAlign || column.align,
                height: headerHeightPx
              },
              column.headerCellStyle
            ]}
            colspan={colSpan}
            rowspan={rowSpan}
            data-col-key={key}
            onContextmenu={
              onContextmenu
                ? (event) => {
                    cancelEdit()
                    call(
                      onContextmenu,
                      makeContextmenuParams('header', event, {
                        column,
                        columnKey: key,
                        columnIndex: colIndex
                      })
                    )
                  }
                : undefined
            }
            class={[
              `${mergedClsPrefix}-data-table-th`,
              (leftFixed || rightFixed)
              && `${mergedClsPrefix}-data-table-th--fixed-${
                leftFixed ? 'left' : 'right'
              }`,
              {
                [`${mergedClsPrefix}-data-table-th--selection`]:
                  column.type === 'selection',
                [`${mergedClsPrefix}-data-table-th--index`]:
                  column.type === 'index',
                [`${mergedClsPrefix}-data-table-th--last`]: isLast
              },
              column.className,
              column.headerCellClassName
            ]}
          >
            {createColumnVNode()}
          </CellComponent>
        )
      })

    if (virtualScrollHeader) {
      const { headerHeight } = this

      const {
        getColumnLeft,
        leftFixedCount: leftFixedColsCount,
        resolveWindow,
        rightFixedCount: rightFixedColsCount
      } = this.virtualColumnLayout

      return (
        <VVirtualList
          ref="virtualListRef"
          class={`${mergedClsPrefix}-data-table-base-table-header`}
          style={{ height: pxfy(headerHeight) }}
          onScroll={this.handleTableHeaderScroll}
          columns={cols}
          itemSize={headerHeight}
          showScrollbar={false}
          items={[{}]}
          itemResizable={false}
          visibleItemsTag={VirtualListItemWrapper}
          visibleItemsProps={{
            clsPrefix: mergedClsPrefix,
            id: componentId,
            cols,
            width: formatLength(this.scrollX)
          }}
          renderItemWithCols={({ startColIndex, endColIndex }) => {
            const row = resolveWindow(
              startColIndex,
              endColIndex
            ).columns.map<RowItem>((col) => {
              return {
                column: col.column,
                isLast: col.index === cols.length - 1,
                colIndex: col.index,
                colSpan: 1,
                rowSpan: 1
              }
            })

            const cells = renderRow(row, getColumnLeft, pxfy(headerHeight))

            cells.splice(
              leftFixedColsCount,
              0,
              <th
                colspan={cols.length - leftFixedColsCount - rightFixedColsCount}
                style={{
                  pointerEvents: 'none',
                  visibility: 'hidden',
                  height: 0
                }}
              />
            )
            return <tr style={{ position: 'relative' }}>{cells}</tr>
          }}
        >
          {{
            default: ({
              renderedItemWithCols
            }: {
              renderedItemWithCols: VNodeChild
            }) => renderedItemWithCols
          }}
        </VVirtualList>
      )
    }

    const theadVNode = (
      <thead
        class={`${mergedClsPrefix}-data-table-thead`}
        data-n-id={componentId}
        onClick={cancelEdit}
      >
        {rows.map((row) => {
          return (
            <tr class={`${mergedClsPrefix}-data-table-tr`}>
              {renderRow(row, null, undefined)}
            </tr>
          )
        })}
      </thead>
    )
    if (!discrete) {
      return theadVNode
    }
    const { handleTableHeaderScroll, scrollX } = this
    return (
      <div
        class={`${mergedClsPrefix}-data-table-base-table-header`}
        onScroll={handleTableHeaderScroll}
        onClick={cancelEdit}
      >
        <table
          class={`${mergedClsPrefix}-data-table-table`}
          style={{
            minWidth: '100%',
            tableLayout: mergedTableLayout,
            width: formatLength(scrollX)
          }}
        >
          <colgroup>
            {cols.map(col => (
              <col key={col.key} style={col.style} />
            ))}
          </colgroup>
          {theadVNode}
        </table>
      </div>
    )
  }
})
