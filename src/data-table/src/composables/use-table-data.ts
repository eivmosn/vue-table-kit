import type {
  ColumnKey,
  DataTableSetupProps,
  InternalRowData,
  RowKey,
  TableBaseColumn,
  TableColumn,
  TableSelectionColumn
} from '../interface'
import { useMemo } from 'vooks'
import { computed, ref, shallowRef, watch } from 'vue'
import { createTreeMate } from '../../../tree/src'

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
  /**
   * Only the tree structure is relevant to TreeMate.  Keeping this source
   * separate from expandedRowKeys is important: expanding a row changes the
   * flattened display list, but it does not change the tree model itself.
   * Reading the complete reactive data object from a computed TreeMate model
   * made Vue invalidate and rebuild 30k nodes during every expand/collapse.
   */
  const treeStructureRef = computed(() => {
    const data = props.data
    const getKey = props.rowKey
    const childrenKey = props.childrenKey
    const structure: Array<readonly [RowKey, unknown, number]> = []
    // Read the complete structural shape (keys, child references and lengths)
    // without touching unrelated row fields. This makes deep lazy-load and
    // nested child replacement observable while remaining independent from
    // expandedRowKeys, so expand/collapse does not rebuild TreeMate.
    const stack: InternalRowData[] = data.slice().reverse()
    while (stack.length) {
      const row = stack.pop()!
      const children = row[childrenKey] as InternalRowData[] | undefined
      structure.push([
        (getKey ? getKey(row) : row.key) as RowKey,
        children,
        children?.length ?? 0
      ])
      if (Array.isArray(children) && children.length) {
        for (let index = children.length - 1; index >= 0; index--)
          stack.push(children[index])
      }
    }
    return structure
  })

  function createTreeMateModel() {
    return createTreeMate<InternalRowData>(props.data, {
      ignoreEmptyChildren: true,
      getKey: props.rowKey,
      getChildren: rowData => rowData[props.childrenKey],
      getDisabled: rowData => selectionColumnRef.value?.disabled?.(rowData) === true
    })
  }

  // Keep the model stable while only expandedRowKeys changes. The structural
  // source still invalidates when rows are replaced, keys change, or a row's
  // children reference is assigned (the usual lazy-load path).
  const treeMateStateRef = shallowRef(createTreeMateModel())
  let previousTreeStructure = treeStructureRef.value
  watch(
    [treeStructureRef, () => props.data, () => props.childrenKey, selectionColumnRef],
    ([nextTreeStructure, nextData], [lastTreeStructure, lastData]) => {
      if (nextData !== lastData) {
        previousTreeStructure = nextTreeStructure
        treeMateStateRef.value = createTreeMateModel()
        return
      }
      // An inline rowKey function is commonly recreated by the parent on
      // every render. Compare the actual keys/children instead of treating
      // that function identity change as a tree change.
      const previous = lastTreeStructure ?? previousTreeStructure
      if (
        nextTreeStructure.length === previous.length
        && nextTreeStructure.every((entry, index) => {
          const oldEntry = previous[index]
          return oldEntry !== undefined
            && entry[0] === oldEntry[0]
            && entry[1] === oldEntry[1]
            && entry[2] === oldEntry[2]
        })
      ) {
        previousTreeStructure = nextTreeStructure
        return
      }
      previousTreeStructure = nextTreeStructure
      treeMateStateRef.value = createTreeMateModel()
    },
    { flush: 'sync' }
  )
  const treeMateRef = computed(() => treeMateStateRef.value)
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
