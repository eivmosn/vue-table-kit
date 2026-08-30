import type { ColumnKey, RowKey } from './basic'

// 编辑态：同一时刻最多编辑一个单元格(cell)或一行(row)
export interface DataTableEditState {
  kind: 'cell' | 'row'
  rowKey: RowKey
  // 进入编辑时用户点击的列（聚焦目标）；cell 模式即编辑列，row 模式仍记录点击列
  colKey?: ColumnKey
}
