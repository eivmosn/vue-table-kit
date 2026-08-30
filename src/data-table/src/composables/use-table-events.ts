import type { ComputedRef, HTMLAttributes } from 'vue'
import type {
  ColumnKey,
  DataTableContextmenuParams,
  DataTableRowActions,
  DataTableSetupProps,
  RowData,
  RowKey,
  TableColumn
} from '../interface'
import type { TreeRowPath } from '../row-drag/interface'
import { computed } from 'vue'
import { call } from '../../../_utils'
import {
  insertRowAbove,
  insertRowBelow,
  insertTreeNodeAbove,
  insertTreeNodeBelow,
  moveRowDown,
  moveRowToBottom,
  moveRowToTop,
  moveRowUp,
  moveTreeNodeDown,
  moveTreeNodeToBottom,
  moveTreeNodeToTop,
  moveTreeNodeUp
} from '../row-drag/row-operations'
import { getColumnValue } from '../utils/index'

export interface TableRowEventRenderInfo {
  rowData: RowData
  rowIndex: number
  rowKey: RowKey
  treePath?: TreeRowPath
}

export interface TableCellEventRenderInfo extends TableRowEventRenderInfo {
  column: TableColumn<RowData>
  columnIndex: number
  columnKey: ColumnKey
}

/**
 * 无副作用纯函数：根据触发区域和上下文，组装统一的右键菜单事件参数。
 *
 * 供表头(header)、单元格(cell)、表尾(summary)三处复用，保证参数结构一致。
 *
 * @param type - 触发区域类型
 * @param event - 原生鼠标右键事件
 * @param extra - 各区域可提供的上下文字段
 * @param actions - cell 区域的标准行操作方法（可选）
 * @returns 统一的右键菜单参数对象
 */
export function makeContextmenuParams(
  type: 'header' | 'cell' | 'summary',
  event: MouseEvent,
  extra: Partial<
    Pick<
      TableCellEventRenderInfo,
      'column' | 'columnKey' | 'columnIndex' | 'rowData' | 'rowKey' | 'rowIndex'
    >
  > = {},
  actions?: DataTableRowActions,
  getValue?: () => any
): DataTableContextmenuParams {
  if (type === 'header') {
    return {
      type,
      event,
      column: extra.column!,
      columnKey: extra.columnKey!,
      columnIndex: extra.columnIndex!
    }
  }
  if (type === 'cell') {
    return {
      type,
      event,
      rowData: extra.rowData!,
      rowKey: extra.rowKey!,
      rowIndex: extra.rowIndex!,
      column: extra.column!,
      columnKey: extra.columnKey!,
      columnIndex: extra.columnIndex!,
      actions,
      getValue
    }
  }
  // summary：与 header 一样携带列信息
  return {
    type,
    event,
    column: extra.column!,
    columnKey: extra.columnKey!,
    columnIndex: extra.columnIndex!,
    getValue
  }
}

/**
 * 构建标准行操作方法（绑定当前数据与数据更新回调），供右键菜单参数使用。
 *
 * 内部调用 row-operations 纯函数计算结果，再通过 onUpdateData 更新表格，
 * 对外暴露的都是零参数/可带 newRow 的便捷方法。
 *
 * @param getData - 获取当前表格数据
 * @param onUpdateData - 更新表格数据
 * @param rowIndex - 当前行的索引
 * @returns 一组行操作方法
 */
export function createRowActions(
  getData: () => RowData[],
  onUpdateData: (data: RowData[]) => void,
  rowIndex: number,
  treePath: TreeRowPath | undefined,
  childrenKey: string
): DataTableRowActions {
  // 树形节点走树形操作，扁平行走扁平操作，对用户完全透明
  const isTree = treePath !== undefined

  function applyResult(
    result: RowData[] | null | undefined
  ): void {
    if (result != null)
      onUpdateData(result)
  }

  const data = getData()
  const tp = treePath as TreeRowPath

  return {
    moveUp: () => applyResult(
      isTree
        ? moveTreeNodeUp(data, tp, childrenKey)
        : moveRowUp(data, rowIndex)
    ),
    moveDown: () => applyResult(
      isTree
        ? moveTreeNodeDown(data, tp, childrenKey)
        : moveRowDown(data, rowIndex)
    ),
    moveToTop: () => applyResult(
      isTree
        ? moveTreeNodeToTop(data, tp, childrenKey)
        : moveRowToTop(data, rowIndex)
    ),
    moveToBottom: () => applyResult(
      isTree
        ? moveTreeNodeToBottom(data, tp, childrenKey)
        : moveRowToBottom(data, rowIndex)
    ),
    insertAbove: (newRow?: RowData) => applyResult(
      isTree
        ? insertTreeNodeAbove(data, tp, childrenKey, newRow ?? {})
        : insertRowAbove(data, rowIndex, newRow ?? {})
    ),
    insertBelow: (newRow?: RowData) => applyResult(
      isTree
        ? insertTreeNodeBelow(data, tp, childrenKey, newRow ?? {})
        : insertRowBelow(data, rowIndex, newRow ?? {})
    )
  }
}

interface UseTableEventsOptions {
  props: DataTableSetupProps
  // 右键触发前取消当前编辑（可选）
  cancelEdit?: () => void
  // 构建右键参数里的标准行操作方法
  getData?: () => RowData[]
  onUpdateData?: (data: RowData[]) => void
  // 树形数据的子节点字段名（用户可自定义）
  childrenKey: string
}

/**
 * 创建普通数据行和单元格的表格级鼠标事件属性。
 *
 * @param options - 表格事件回调配置
 * @returns 行与单元格事件属性生成方法
 */
export function useTableEvents(options: UseTableEventsOptions): {
  getCellEventProps: (
    info: TableCellEventRenderInfo
  ) => HTMLAttributes | undefined
  getRowEventProps: (
    info: TableRowEventRenderInfo
  ) => HTMLAttributes | undefined
  hasCellEventsRef: ComputedRef<boolean>
  hasRowEventsRef: ComputedRef<boolean>
} {
  const hasCellEventsRef = computed(() => {
    const { onCellClick, onCellDblclick, onContextmenu } = options.props
    // 右键菜单独立于编辑交互，编辑模式下仍触发
    if (onContextmenu)
      return true
    if (options.props.editable)
      return false
    return !!(onCellClick || onCellDblclick)
  })
  const hasRowEventsRef = computed(() => {
    // 编辑模式下抑制行业务事件，点击只用于进入/退出编辑
    if (options.props.editable)
      return false
    const { onRowClick, onRowDblclick } = options.props
    return !!(onRowClick || onRowDblclick)
  })

  /**
   * 根据当前行数据生成表格级行事件属性。
   *
   * @param info - 当前渲染行的上下文
   * @returns 仅包含已配置回调的行事件属性
   */
  function getRowEventProps(
    info: TableRowEventRenderInfo
  ): HTMLAttributes | undefined {
    const { onRowClick, onRowDblclick } = options.props
    if (!onRowClick && !onRowDblclick)
      return undefined
    return {
      onClick: onRowClick
        ? event => call(onRowClick, { ...info, event })
        : undefined,
      onDblclick: onRowDblclick
        ? event => call(onRowDblclick, { ...info, event })
        : undefined
    }
  }

  /**
   * 根据当前行列数据生成表格级单元格事件属性。
   *
   * @param info - 当前渲染单元格的上下文
   * @returns 仅包含已配置回调的单元格事件属性
   */
  function getCellEventProps(
    info: TableCellEventRenderInfo
  ): HTMLAttributes | undefined {
    const { onCellClick, onCellDblclick, onContextmenu } = options.props
    if (!onCellClick && !onCellDblclick && !onContextmenu)
      return undefined
    // 编辑模式下 click/dblclick 用于进入/退出编辑，抑制业务回调
    const editable = options.props.editable
    return {
      onClick: onCellClick && !editable
        ? event => call(onCellClick, { ...info, event })
        : undefined,
      onContextmenu: onContextmenu
        ? (event) => {
            // 右键先取消当前编辑，再触发菜单回调
            options.cancelEdit?.()
            call(
              onContextmenu,
              makeContextmenuParams(
                'cell',
                event,
                info,
                buildCellActions(info),
                () => getColumnValue(info.rowData, info.columnKey)
              )
            )
          }
        : undefined,
      onDblclick: onCellDblclick && !editable
        ? event => call(onCellDblclick, { ...info, event })
        : undefined
    }
  }

  function buildCellActions(
    info: TableCellEventRenderInfo
  ): DataTableRowActions | undefined {
    if (!options.getData || !options.onUpdateData)
      return undefined
    return createRowActions(
      options.getData,
      options.onUpdateData,
      info.rowIndex,
      info.treePath,
      options.childrenKey
    )
  }

  return {
    getCellEventProps,
    getRowEventProps,
    hasCellEventsRef,
    hasRowEventsRef
  }
}
