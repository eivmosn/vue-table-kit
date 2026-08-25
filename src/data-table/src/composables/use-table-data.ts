import type {
  ColumnKey,
  DataTableSetupProps,
  InternalRowData,
  RowKey,
  TableBaseColumn,
  TableColumn,
  TableSelectionColumn
} from '../interface'
import { createTreeMate } from 'treemate'
import { useMemo } from 'vooks'
import { computed, ref } from 'vue'

function findSelectionColumn(columns: TableColumn[]): TableSelectionColumn | null {
  for (const column of columns) {
    if ('children' in column) {
      const nested = findSelectionColumn(column.children)
      if (nested)
        return nested
    }
    else if (column.type === 'selection') {
      return column
    }
  }
  return null
}

export function useTableData(props: DataTableSetupProps) {
  const selectionColumnRef = computed(() => findSelectionColumn(props.columns))
  const treeMateRef = computed(() => createTreeMate<InternalRowData>(props.data, {
    ignoreEmptyChildren: true,
    getKey: props.rowKey,
    getChildren: rowData => rowData[props.childrenKey],
    getDisabled: rowData => selectionColumnRef.value?.disabled?.(rowData) === true
  }))
  const childTriggerColIndexRef = useMemo<number>(() => {
    let firstContentfulColIndex: number | null = null
    for (let index = 0; index < props.columns.length; index++) {
      const column = props.columns[index]
      if (!column.type && firstContentfulColIndex === null)
        firstContentfulColIndex = index
      if ('tree' in column && column.tree)
        return index
    }
    return firstContentfulColIndex ?? 0
  })
  const currentPageRef = computed(() => 1)
  const paginatedDataRef = computed(() => treeMateRef.value.treeNodes)
  const rawPaginatedDataRef = computed(() => (
    paginatedDataRef.value.map(node => node.rawNode)
  ))
  function onUnstableColumnResize(
    resizedWidth: number,
    limitedWidth: number,
    column: TableBaseColumn,
    getColumnWidth: (key: ColumnKey) => number | undefined
  ): void {
    props.onUnstableColumnResize?.(
      resizedWidth,
      limitedWidth,
      column,
      getColumnWidth
    )
  }
  return {
    treeMateRef,
    mergedCurrentPageRef: currentPageRef,
    paginatedDataRef,
    rawPaginatedDataRef,
    hoverKeyRef: ref<RowKey | null>(null),
    selectionColumnRef,
    childTriggerColIndexRef,
    onUnstableColumnResize
  }
}
