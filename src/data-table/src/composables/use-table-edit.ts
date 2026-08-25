import type { Ref } from 'vue'
import type {
  DataTableEditState,
  DataTableSetupProps,
  RowKey
} from '../interface'
import { computed, nextTick, ref } from 'vue'

/**
 * 底层表格编辑态维护。
 *
 * - 同一时刻只允许一个单元格(cell)或一行(row)处于编辑中。
 * - 编辑模式由 props.editMode 决定；props.editable 控制是否启用编辑。
 * - 进入编辑时自动结束上一个编辑态；调用 cancelEdit 取消。
 *
 * 聚焦调度：进入编辑后 nextTick，优先聚焦用户点击列的输入元素；
 * 若该列无可聚焦元素，则回退聚焦当前编辑行内第一个可聚焦元素。
 */
export function useTableEdit(props: DataTableSetupProps): {
  editingRef: Ref<DataTableEditState | null>
  editModeRef: Ref<'cell' | 'row'>
  isEditingCell: (rowKey: RowKey, colKey?: string | number) => boolean
  isRowEditing: (rowKey: RowKey) => boolean
  startCellEdit: (rowKey: RowKey, colKey: string | number) => void
  startRowEdit: (rowKey: RowKey, colKey: string | number) => void
  cancelEdit: () => void
  // 供单元格插槽把编辑态元素注册进来，用于统一聚焦调度
  registerFocusEl: (colKey: string | number, el: HTMLElement | null) => void
} {
  const editModeRef = computed(() => props.editMode ?? 'cell')
  const editingRef = ref<DataTableEditState | null>(null)
  // 当前编辑行内已注册的可聚焦元素，按列 key 索引，用于聚焦调度
  const focusElsMap = new Map<string | number, HTMLElement>()

  function registerFocusEl(colKey: string | number, el: HTMLElement | null): void {
    if (el)
      focusElsMap.set(colKey, el)
    else
      focusElsMap.delete(colKey)
  }

  // nextTick 后统一聚焦：优先点击列，否则回退第一个可聚焦元素
  function scheduleFocus(): void {
    void nextTick(() => {
      const current = editingRef.value
      if (!current)
        return
      const clicked = current.colKey !== undefined
        ? focusElsMap.get(current.colKey)
        : undefined
      const target = clicked ?? focusElsMap.values().next().value
      target?.focus?.()
    })
  }

  function startCellEdit(rowKey: RowKey, colKey: string | number): void {
    // 清理上一次编辑残留的聚焦元素，保证聚焦目标唯一
    focusElsMap.clear()
    editingRef.value = { kind: 'cell', rowKey, colKey }
    scheduleFocus()
  }

  function startRowEdit(rowKey: RowKey, colKey: string | number): void {
    // row 模式也记录点击的单格，作为聚焦目标
    focusElsMap.clear()
    editingRef.value = { kind: 'row', rowKey, colKey }
    scheduleFocus()
  }

  function cancelEdit(): void {
    editingRef.value = null
    focusElsMap.clear()
  }

  function isEditingCell(rowKey: RowKey, colKey?: string | number): boolean {
    const current = editingRef.value
    if (!current)
      return false
    if (current.kind === 'row')
      return current.rowKey === rowKey
    if (current.kind === 'cell') {
      return current.rowKey === rowKey && current.colKey === colKey
    }
    return false
  }

  function isRowEditing(rowKey: RowKey): boolean {
    const current = editingRef.value
    return !!current && current.rowKey === rowKey
  }

  return {
    editingRef,
    editModeRef,
    isEditingCell,
    isRowEditing,
    startCellEdit,
    startRowEdit,
    cancelEdit,
    registerFocusEl
  }
}
