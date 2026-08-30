import type { VNode, VNodeChild } from 'vue'
import type { InternalRowData } from './basic'
import type { TableBaseColumn } from './column'

export interface DataTableCellSlotProps<T = InternalRowData> {
  rowData: T
  rowIndex: number
  column: TableBaseColumn<T>
  columnIndex: number
  // 当前单元格是否处于编辑态
  isEditing: boolean
  // 绑定到编辑态根元素上的 callback ref，进入编辑时组件会自动尝试调用其 focus
  editFocusRef: (el: any) => void
}

export type DataTableSlots<T = InternalRowData> = {
  default?: () => VNode[]
  empty?: () => VNode[]
  loading?: () => VNode[]
} & {
  // 按列 key 命名的单元格具名插槽，例如 <template #owner="{ rowData }">
  [key: string]: ((props: DataTableCellSlotProps<T>) => VNodeChild) | undefined
}
