import type { CSSProperties, VNodeChild } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
import type { useBodyExpand } from '../../composables/use-body-expand'
import type { useBodySelection } from '../../composables/use-body-selection'
import type { ColItem } from '../../composables/use-group-header'
import type { useRowDrag } from '../../composables/use-row-drag'
import type {
  ColumnKey,
  DataTableSlots,
  InternalRowData,
  RenderExpandIcon,
  RowKey,
  TableBaseColumn,
  TmNode
} from '../../interface'
import { repeat } from 'seemly'
import { h } from 'vue'
import RenderSafeCheckbox from '../BodyCheckbox'
import RenderSafeRadio from '../BodyRadio'
import ExpandTrigger from '../ExpandTrigger'
import { renderDataTableCell } from '../TableCell'

/** 单元格内容渲染上下文；使用纯函数避免在列表热路径创建额外组件。 */
export interface BodyCellContentContext {
  column: ColItem['column']
  cellIsSummary: boolean
  cellRowData: InternalRowData
  cellRowKey: RowKey
  // 汇总行的 tmNode 是内部构造的简化对象，此处保持 RowRenderInfo 的联合类型
  cellTmNode: RowRenderInfo['tmNode']
  cellExpanded: boolean
  colIndex: number
  mergedClsPrefix: string
  treeLevel: number
  indentStyle: CSSProperties | undefined
  loadingKeySet: Set<RowKey>
  handleUpdateExpanded: ReturnType<typeof useBodyExpand>['handleUpdateExpanded']
  currentPage: number
  handleCheckboxUpdateChecked: ReturnType<typeof useBodySelection>['handleCheckboxUpdateChecked']
  handleRadioUpdateChecked: ReturnType<typeof useBodySelection>['handleRadioUpdateChecked']
  renderIndexCell: ReturnType<typeof useRowDrag>['renderIndexCell']
  rowDragEnabled: boolean
  visibleRowNumberMap: Map<RowKey, number>
  isEditingCell: (rowKey: RowKey, colKey?: ColumnKey) => boolean
  registerFocusEl: (colKey: ColumnKey, el: HTMLElement | null) => void
  isTreeCell: boolean
  cellActualRowIndex: number
  renderExpandIcon?: RenderExpandIcon
  renderCell?: (
    value: any,
    rowData: object,
    column: TableBaseColumn
  ) => VNodeChild
  dataTableSlots: DataTableSlots
}

/**
 * 渲染树形、选择、序号、展开及普通数据列的单元格内容。
 *
 * @param context - 当前单元格数据和交互处理函数
 * @returns 单元格内容 VNode
 */
export function renderBodyCellContent(context: BodyCellContentContext): VNodeChild {
  const { column, cellIsSummary, cellRowData, cellRowKey, cellTmNode, cellExpanded, colIndex, mergedClsPrefix, treeLevel, indentStyle, loadingKeySet, handleUpdateExpanded, currentPage, handleCheckboxUpdateChecked, handleRadioUpdateChecked, renderIndexCell, rowDragEnabled, visibleRowNumberMap, isEditingCell, registerFocusEl, isTreeCell, cellActualRowIndex } = context
  return isTreeCell ? (
    <div
      class={[
        `${mergedClsPrefix}-data-table-tree-cell`,
        column.ellipsis
        && `${mergedClsPrefix}-data-table-tree-cell--ellipsis`
      ]}
    >
      {[
        repeat(
          treeLevel,
          <div
            class={`${mergedClsPrefix}-data-table-indent`}
            style={indentStyle}
          />
        ),
        cellIsSummary
        || !('isLeaf' in cellTmNode)
        || cellTmNode.isLeaf ? (
              <div
                class={`${mergedClsPrefix}-data-table-expand-placeholder`}
              />
            ) : (
              <ExpandTrigger
                class={`${mergedClsPrefix}-data-table-expand-trigger`}
                clsPrefix={mergedClsPrefix}
                expanded={cellExpanded}
                rowData={cellRowData}
                renderExpandIcon={context.renderExpandIcon}
                loading={loadingKeySet.has(cellRowKey)}
                onClick={() => {
                  handleUpdateExpanded(cellRowKey, cellTmNode as TmNode)
                }}
              />
            )
      ]}
      <div
        class={`${mergedClsPrefix}-data-table-tree-cell__content`}
      >
        {renderDataTableCell({
          clsPrefix: mergedClsPrefix,
          index: cellActualRowIndex,
          columnIndex: colIndex,
          rowKey: cellRowKey,
          row: cellRowData,
          column: column as TableBaseColumn,
          isSummary: cellIsSummary,
          renderCell: context.renderCell,
          slots: context.dataTableSlots,
          isCellEditing: isEditingCell,
          registerFocusEl
        })}
      </div>
    </div>
  ) : column.type === 'selection' ? (
    !cellIsSummary ? (
      column.multiple === false ? (
        <RenderSafeRadio
          key={currentPage}
          rowKey={cellRowKey}
          disabled={cellTmNode.disabled}
          onUpdateChecked={() => {
            handleRadioUpdateChecked(cellTmNode as TmNode)
          }}
        />
      ) : (
        <RenderSafeCheckbox
          key={currentPage}
          rowKey={cellRowKey}
          disabled={cellTmNode.disabled}
          onUpdateChecked={(checked: boolean, e) => {
            handleCheckboxUpdateChecked(
              cellTmNode as TmNode,
              checked,
              e.shiftKey
            )
          }}
        />
      )
    ) : null
  ) : column.type === 'index' ? (
    !cellIsSummary ? (
      renderIndexCell({
        column,
        draggable: rowDragEnabled,
        index:
          visibleRowNumberMap.get(cellRowKey)
          ?? cellActualRowIndex + 1,
        // draggableText 的 rowIndex 与序号单元格显示的数字保持一致：
        // 使用视觉可见行号（从 1 起），而非分页源原始索引（树形/展开行会跑偏）。
        rowIndex:
          visibleRowNumberMap.get(cellRowKey)
          ?? cellActualRowIndex + 1,
        rowData: cellRowData,
        rowKey: cellRowKey,
        treeNode: cellTmNode as TmNode
      })
    ) : null
  ) : column.type === 'expand' ? (
    !cellIsSummary ? (
      !column.expandable
      || column.expandable?.(cellRowData) ? (
            <ExpandTrigger
              clsPrefix={mergedClsPrefix}
              rowData={cellRowData}
              expanded={cellExpanded}
              renderExpandIcon={context.renderExpandIcon}
              onClick={() => {
                handleUpdateExpanded(cellRowKey, null)
              }}
            />
          ) : null
    ) : null
  ) : (
    renderDataTableCell({
      clsPrefix: mergedClsPrefix,
      index: cellActualRowIndex,
      columnIndex: colIndex,
      rowKey: cellRowKey,
      row: cellRowData,
      column,
      isSummary: cellIsSummary,
      renderCell: context.renderCell,
      slots: context.dataTableSlots,
      isCellEditing: isEditingCell,
      registerFocusEl
    })
  )
}
