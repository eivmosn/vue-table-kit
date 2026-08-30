import type { Ref } from 'vue'
import type { RowData, RowKey } from '../interface'
import { warn } from '../../../_utils'

/** 正文选择逻辑的依赖。 */
export interface BodySelectionOptions {
  paginatedDataRef: Ref<Array<{ key: RowKey, disabled?: boolean }>>
  getRowInfo: (key: RowKey) => RowData | undefined
  doCheck: (key: RowKey | RowKey[], single: boolean, row: RowData) => void
  doUncheck: (key: RowKey | RowKey[], row: RowData) => void
}

/**
 * 创建正文复选框与单选框处理函数。
 *
 * @param options - 选择数据和更新回调
 * @returns 选择事件处理方法
 */
export function useBodySelection(options: BodySelectionOptions) {
  let lastSelectedKey: RowKey = ''

  /** 处理复选框更新，并支持 Shift 区间选择。 */
  function handleCheckboxUpdateChecked(
    tmNode: { key: RowKey },
    checked: boolean,
    shiftKey: boolean
  ): void {
    const rowInfo = options.getRowInfo(tmNode.key)
    if (!rowInfo) {
      warn('data-table', `fail to get row data with key ${tmNode.key}`)
      return
    }
    if (shiftKey) {
      const lastIndex = options.paginatedDataRef.value.findIndex(item => item.key === lastSelectedKey)
      if (lastIndex !== -1) {
        const currentIndex = options.paginatedDataRef.value.findIndex(item => item.key === tmNode.key)
        const start = Math.min(lastIndex, currentIndex)
        const end = Math.max(lastIndex, currentIndex)
        const rowKeys = options.paginatedDataRef.value.slice(start, end + 1).filter(item => !item.disabled).map(item => item.key)
        checked ? options.doCheck(rowKeys, false, rowInfo) : options.doUncheck(rowKeys, rowInfo)
        lastSelectedKey = tmNode.key
        return
      }
    }
    checked ? options.doCheck(tmNode.key, false, rowInfo) : options.doUncheck(tmNode.key, rowInfo)
    lastSelectedKey = tmNode.key
  }

  /** 处理单选框更新。 */
  function handleRadioUpdateChecked(tmNode: { key: RowKey }): void {
    const rowInfo = options.getRowInfo(tmNode.key)
    if (!rowInfo) {
      warn('data-table', `fail to get row data with key ${tmNode.key}`)
      return
    }
    options.doCheck(tmNode.key, true, rowInfo)
  }

  return { handleCheckboxUpdateChecked, handleRadioUpdateChecked }
}
