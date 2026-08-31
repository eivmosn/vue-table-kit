import type { PropType, VNodeChild } from 'vue'
import type { ColItem, RowItem } from '../composables/use-group-header'
import type {
  ColumnKey,
  TableBaseColumn,
  TableColumnGroup,
  TableExpandColumn,
  TableIndexColumn
} from '../interface'
import type { VirtualListInst } from '../virtualization'
import { pxfy } from 'seemly'
import { defineComponent, Fragment, h, inject, ref } from 'vue'
import { call, formatLength } from '../../../_utils'
import { Checkbox } from '../../../checkbox'
import { Ellipsis } from '../../../ellipsis'
import { makeContextmenuParams } from '../composables/use-table-events'
import { dataTableCheckKey, dataTableDataKey, dataTableEditKey, dataTableLayoutKey, dataTableScrollKey, dataTableThemeKey } from '../interface'
import { getColKey, isColumnResizable } from '../utils/index'
import { VirtualList } from '../virtualization'
import { createColumnResizeController } from './header/column-resize'
import ResizeButton from './header/ResizeButton'
import VirtualListHeaderTable from './header/VirtualListHeaderTable'
import { getNativeTitle, shouldShowNativeTitle } from './TableCell'

function renderTitle(
  column:
    TableExpandColumn | TableIndexColumn | TableBaseColumn | TableColumnGroup
): VNodeChild {
  return typeof column.title === 'function'
    ? column.title(column as never)
    : column.title
}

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
      componentId
    } = inject(dataTableThemeKey)!
    const {
      scrollXRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      rowsRef,
      colsRef,
      virtualColumnLayoutRef,
      mergedTableLayoutRef,
      virtualScrollHeaderRef,
      headerHeightRef,
      showLineKeysSetRef
    } = inject(dataTableLayoutKey)!
    const { mergedCurrentPageRef } = inject(dataTableDataKey)!
    const {
      allRowsCheckedRef,
      someRowsCheckedRef,
      headerCheckboxDisabledRef,
      doUncheckAll,
      doCheckAll
    } = inject(dataTableCheckKey)!
    const { cancelEdit } = inject(dataTableEditKey)!
    const {
      onUnstableColumnResize,
      doUpdateResizableWidth,
      handleTableHeaderScroll
    } = inject(dataTableScrollKey)!
    const virtualListRef = ref<VirtualListInst | null>()
    const cellElsRef = ref<Record<ColumnKey, HTMLTableCellElement>>({})
    function handleCheckboxUpdateChecked(): void {
      if (allRowsCheckedRef.value) {
        doUncheckAll()
      }
      else {
        doCheckAll()
      }
    }
    const {
      handleColumnResizeStart,
      handleColumnResizePreview,
      handleColumnResizeEnd
    } = createColumnResizeController({
      colsRef,
      cellElsRef,
      mergedClsPrefixRef,
      onUnstableColumnResize,
      doUpdateResizableWidth
    })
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
          // 最后一列不允许拖拽：调整它会同时改变表格总宽，
          // 在有边界高度的场景下容易造成列宽与实际内容错位
          if (isLast)
            return null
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
        <VirtualList
          ref="virtualListRef"
          class={`${mergedClsPrefix}-data-table-base-table-header`}
          style={{ height: pxfy(headerHeight) }}
          onScroll={this.handleTableHeaderScroll}
          columns={cols}
          itemSize={headerHeight}
          showScrollbar={false}
          items={[{}]}
          itemResizable={false}
          visibleItemsTag={VirtualListHeaderTable}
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
        </VirtualList>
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
