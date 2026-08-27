import type { VNodeChild } from 'vue'

export type VirtualListItemData = Record<string, any>

export interface VirtualListScrollToOptions extends ScrollToOptions {
  index?: number
  key?: number | string
  position?: 'top' | 'bottom'
  debounce?: boolean
}

export interface VirtualListColumn extends Record<string, any> {
  key?: number | string
  width: number
}

export type VirtualListRenderCol = (props: {
  item: VirtualListItemData
  column: VirtualListColumn
  left: number
}) => VNodeChild

export type VirtualListRenderItemWithCols = (props: {
  itemIndex: number
  startColIndex: number
  endColIndex: number
  allColumns: VirtualListColumn[]
  item: VirtualListItemData
  getLeft: (index: number) => number
}) => VNodeChild
