import type { VNodeChild } from 'vue'
import type {
  DataTableCellSlotProps,
  DataTableCellTypeContext,
  InternalRowData,
  RowKey,
  SummaryRowData,
  TableBaseColumn
} from '../interface'
import { h } from 'vue'
import Ellipsis from '../../../ellipsis/src/Ellipsis'
import { renderTagCell } from '../cell-types/tag'
import { getColumnValue, getSummaryCell } from '../utils/index'

interface RenderDataTableCellOptions {
  clsPrefix: string
  column: TableBaseColumn
  index: number
  columnIndex: number
  isSummary: boolean
  rowKey: RowKey
  renderCell?: (
    value: any,
    rowData: object,
    column: TableBaseColumn
  ) => VNodeChild
  row: InternalRowData
  slots: Record<string, ((props: DataTableCellSlotProps) => VNodeChild) | undefined>
  // 判断某单元格是否正在编辑
  isCellEditing: (rowKey: RowKey, colKey?: string | number) => boolean
  // 将编辑态元素注册到统一聚焦调度器
  registerFocusEl: (colKey: string | number, el: HTMLElement | null) => void
}

/**
 * 判断当前省略配置能否复用表格级 Tooltip。
 *
 * @param column - 当前数据列
 * @returns 是否可以使用无组件的共享 Tooltip 标记
 */
export function shouldShowNativeTitle(column: TableBaseColumn): boolean {
  const { ellipsis } = column
  if (!ellipsis || typeof ellipsis !== 'object')
    return false
  if (ellipsis.lineClamp !== undefined || ellipsis.expandTrigger !== undefined)
    return false
  return ellipsis.tooltip === true || typeof ellipsis.tooltip === 'object'
}

export function getNativeTitle(content: VNodeChild): string | undefined {
  return typeof content === 'string' || typeof content === 'number'
    ? String(content)
    : undefined
}

/**
 * 渲染数据表格单元格内容，避免为每个普通单元格创建组件实例。
 *
 * 渲染优先级：编辑态 editor 插槽 > 普通列插槽 > render > cellType > renderCell > 默认取值。
 *
 * @param options - 单元格数据、列配置和主题信息
 * @returns 可直接放入单元格元素的 Vue 子节点
 */
export function renderDataTableCell(
  options: RenderDataTableCellOptions
): VNodeChild {
  const {
    clsPrefix,
    column,
    index,
    columnIndex,
    isSummary,
    rowKey,
    renderCell,
    row,
    slots,
    isCellEditing,
    registerFocusEl
  } = options
  const { render, key, ellipsis, cellType, cellTypeOptions } = column
  let cell: VNodeChild
  const isEditing = !isSummary && isCellEditing(rowKey, key)
  // 列具名插槽优先（仅普通数据单元格，summary 与功能列不用）
  if (!isSummary) {
    // editor 插槽只在当前单元格编辑时读取，避免普通渲染额外查找。
    const editorSlot = isEditing ? slots[`${key}-editor`] : undefined
    const slot = editorSlot || slots[key]
    if (slot) {
      cell = slot({
        rowData: row,
        rowIndex: index,
        column,
        columnIndex,
        isEditing,
        // 编辑态元素注册到聚焦调度器，由组件统一决定聚焦目标
        editFocusRef: (el: any) => {
          if (!isCellEditing(rowKey, key))
            return
          const target = el?.$el ?? el
          registerFocusEl(key, target || null)
        }
      })
    }
    else if (render) {
      cell = render(row, index)
    }
    else if (cellType === 'tag' && (!isEditing || !editorSlot)) {
      const context: DataTableCellTypeContext = {
        value: getColumnValue(row, key),
        rowData: row,
        rowIndex: index,
        column,
        columnIndex
      }
      const options = typeof cellTypeOptions === 'function'
        ? cellTypeOptions(context)
        : cellTypeOptions
      cell = renderTagCell(context, options, clsPrefix)
    }
    else {
      const value = getColumnValue(row, key)
      cell = renderCell ? renderCell(value, row, column) : value as VNodeChild
    }
  }
  else if (isSummary) {
    cell = getSummaryCell(row as SummaryRowData, column)?.value
  }
  else {
    const value = getColumnValue(row, key)
    cell = renderCell ? renderCell(value, row, column) : value as VNodeChild
  }
  if (!ellipsis)
    return cell
  if (shouldShowNativeTitle(column)) {
    return (
      <span
        class={[
          `${clsPrefix}-ellipsis`,
          `${clsPrefix}-data-table-td__ellipsis`
        ]}
        title={getNativeTitle(cell)}
        style={{ textOverflow: 'ellipsis' }}
      >
        {cell}
      </span>
    )
  }
  if (typeof ellipsis === 'object') {
    return (
      <Ellipsis
        {...ellipsis}
      >
        {{ default: () => cell }}
      </Ellipsis>
    )
  }
  return <span class={`${clsPrefix}-data-table-td__ellipsis`}>{cell}</span>
}
