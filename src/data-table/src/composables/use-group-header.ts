import type { ComputedRef, CSSProperties } from 'vue'
import type {
  ColumnKey,
  DataTableSetupProps,
  TableBaseColumn,
  TableColumn,
  TableColumns,
  TableExpandColumn,
  TableIndexColumn,
  TableSelectionColumn
} from '../interface'
import { computed } from 'vue'
import { formatLength } from '../../../_utils'
import { resolveFixedColumnLayout } from '../layouts/fixed-column-layout'
import { createCustomWidthStyle, getColKey } from '../utils/index'
import { resolveTableColumnWidth } from './use-scroll-x'

export interface RowItem {
  colSpan: number
  rowSpan: number
  column: TableColumn
  colIndex: number
  fixed?: 'left' | 'right'
  isLast: boolean
}
export interface ColItem {
  key: string | number
  style: CSSProperties
  column:
    | TableSelectionColumn
    | TableExpandColumn
    | TableIndexColumn
    | TableBaseColumn
  index: number
  fixed?: 'left' | 'right'
  /**
   * The width property is only applied to horizontally virtual scroll table
   */
  width: number
}

type RowItemMap = WeakMap<TableColumn, RowItem>
function getRowsAndCols(
  columns: TableColumns,
  getResizableWidth: (key: ColumnKey) => number | undefined
): {
  hasEllipsis: boolean
  rows: RowItem[][]
  cols: ColItem[]
  dataRelatedCols: Array<
    TableSelectionColumn | TableBaseColumn | TableExpandColumn
  >
  leftFixedColumns: TableColumns
  rightFixedColumns: TableColumns
} {
  const rows: RowItem[][] = []
  const cols: ColItem[] = []
  const dataRelatedCols: Array<
    TableSelectionColumn | TableBaseColumn | TableExpandColumn
  > = []
  const rowItemMap: RowItemMap = new WeakMap()
  let maxDepth = -1
  let totalRowSpan = 0
  let hasEllipsis = false
  let currentLeafIndex = 0
  const {
    fixedByColumn,
    leftColumns: leftFixedColumns,
    rightColumns: rightFixedColumns
  } = resolveFixedColumnLayout(columns)
  function ensureMaxDepth(columns: TableColumns, currentDepth: number): void {
    if (currentDepth > maxDepth) {
      rows[currentDepth] = []
      maxDepth = currentDepth
    }
    columns.forEach((column) => {
      if ('children' in column) {
        ensureMaxDepth(column.children, currentDepth + 1)
      }
      else {
        const key = 'key' in column ? column.key : undefined
        const resizedWidth
          = key === undefined ? undefined : getResizableWidth(key)
        cols.push({
          key: getColKey(column),
          style: createCustomWidthStyle(column, formatLength(resizedWidth)),
          column,
          fixed: fixedByColumn.get(column),
          index: currentLeafIndex++,
          // Used by horizontal virtualization and automatic scroll width.
          width: resolveTableColumnWidth(column, resizedWidth)
        })
        totalRowSpan += 1
        if (!hasEllipsis) {
          hasEllipsis = !!column.ellipsis
        }
        if (column.type !== 'index')
          dataRelatedCols.push(column)
      }
    })
  }
  ensureMaxDepth(columns, 0)
  currentLeafIndex = 0
  function ensureColLayout(columns: TableColumns, currentDepth: number): void {
    let hideUntilIndex = 0
    columns.forEach((column) => {
      if ('children' in column) {
        // do not allow colSpan > 1 for non-leaf th
        // we will execute the calculation logic
        const cachedCurrentLeafIndex = currentLeafIndex
        const rowItem: RowItem = {
          column,
          colIndex: currentLeafIndex,
          colSpan: 0,
          fixed: fixedByColumn.get(column),
          rowSpan: 1,
          isLast: false
        }
        ensureColLayout(column.children, currentDepth + 1)
        column.children.forEach((childColumn) => {
          rowItem.colSpan += rowItemMap.get(childColumn)?.colSpan ?? 0
        })
        if (cachedCurrentLeafIndex + rowItem.colSpan === totalRowSpan) {
          rowItem.isLast = true
        }
        rowItemMap.set(column, rowItem)
        rows[currentDepth].push(rowItem)
      }
      else {
        if (currentLeafIndex < hideUntilIndex) {
          currentLeafIndex += 1
          return
        }
        let colSpan: number = 1
        if ('titleColSpan' in column) {
          colSpan = column.titleColSpan ?? 1
        }
        if (colSpan > 1) {
          hideUntilIndex = currentLeafIndex + colSpan
        }
        const isLast = currentLeafIndex + colSpan === totalRowSpan
        const rowItem: RowItem = {
          column,
          colSpan,
          colIndex: currentLeafIndex,
          fixed: fixedByColumn.get(column),
          rowSpan: maxDepth - currentDepth + 1,
          isLast
        }
        rowItemMap.set(column, rowItem)
        rows[currentDepth].push(rowItem)
        currentLeafIndex += 1
      }
    })
  }
  ensureColLayout(columns, 0)

  return {
    hasEllipsis,
    rows,
    cols,
    dataRelatedCols,
    leftFixedColumns,
    rightFixedColumns
  }
}

export function useGroupHeader(
  props: DataTableSetupProps,
  getResizableWidth: (key: ColumnKey) => number | undefined
): {
  rowsRef: ComputedRef<RowItem[][]>
  colsRef: ComputedRef<ColItem[]>
  hasEllipsisRef: ComputedRef<boolean>
  leftFixedColumnsRef: ComputedRef<TableColumns>
  rightFixedColumnsRef: ComputedRef<TableColumns>
  dataRelatedColsRef: ComputedRef<
    Array<TableSelectionColumn | TableBaseColumn | TableExpandColumn>
  >
} {
  const rowsAndCols = computed(() =>
    getRowsAndCols(props.columns, getResizableWidth)
  )
  return {
    rowsRef: computed(() => rowsAndCols.value.rows),
    colsRef: computed(() => rowsAndCols.value.cols),
    hasEllipsisRef: computed(() => rowsAndCols.value.hasEllipsis),
    leftFixedColumnsRef: computed(() => rowsAndCols.value.leftFixedColumns),
    rightFixedColumnsRef: computed(() => rowsAndCols.value.rightFixedColumns),
    dataRelatedColsRef: computed(() => rowsAndCols.value.dataRelatedCols)
  }
}
