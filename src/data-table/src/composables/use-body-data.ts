import type { ComputedRef, Ref } from 'vue'
import type {
  Expandable,
  RenderExpand,
  RowKey,
  SummaryRowData,
  SummaryRows,
  TmNode
} from '../interface'
import type { ColItem } from './use-group-header'
import { computed } from 'vue'

export interface NormalRowRenderInfo {
  index: number
  key: RowKey
  striped: boolean
  tmNode: TmNode
}

export type RowRenderInfo
  = | {
    isSummaryRow: true
    key: RowKey
    tmNode: {
      rawNode: SummaryRowData
      disabled: boolean
    }
    index: number
  }
  | NormalRowRenderInfo
  | {
    isExpandedRow: true
    tmNode: TmNode
    key: RowKey
    index: number
  }

interface UseBodyDataOptions {
  colsRef: Ref<ColItem[]>
  expandableRef: Ref<Expandable<any> | undefined>
  expandedRowKeysRef: Ref<RowKey[]>
  paginatedDataRef: Ref<TmNode[]>
  renderExpandRef: Ref<RenderExpand | undefined>
  stripedRef: Ref<boolean>
  summaryRowsRef: Ref<SummaryRows>
}

export interface BodyDataInfo {
  displayedData: RowRenderInfo[]
  hasChildren: boolean
  paginatedData: NormalRowRenderInfo[]
  rowDragEnabled: boolean
  rowIndexToKey: Record<number, RowKey>
  visibleRowNumberMap: Map<RowKey, number>
}

/**
 * 按当前展开状态扁平化树形行，并保留根节点原始索引。
 *
 * @param rowInfos - 当前分页的根行
 * @param expandedRowKeys - 已展开节点集合
 * @returns 仅包含当前可见节点的扁平行
 */
function flattenRows(
  rowInfos: NormalRowRenderInfo[],
  expandedRowKeys: Set<RowKey>
): NormalRowRenderInfo[] {
  const flattenedRows: NormalRowRenderInfo[] = []

  /**
   * 递归添加当前层级中可见的树节点。
   *
   * @param nodes - 当前层级节点
   * @param rootIndex - 节点所属根行索引
   */
  function traverse(nodes: TmNode[], rootIndex: number): void {
    nodes.forEach((node) => {
      flattenedRows.push({
        tmNode: node,
        striped: false,
        key: node.key,
        index: rootIndex
      })
      if (node.children && expandedRowKeys.has(node.key)) {
        traverse(node.children, rootIndex)
      }
    })
  }

  rowInfos.forEach((rowInfo) => {
    flattenedRows.push(rowInfo)
    const { children } = rowInfo.tmNode
    if (children && expandedRowKeys.has(rowInfo.key)) {
      traverse(children, rowInfo.index)
    }
  })
  return flattenedRows
}

/**
 * 预计算表格正文渲染所需的稳定行模型，避免滚动时重复全量整理数据。
 *
 * @param options - 正文数据及展开、汇总和列配置引用
 * @returns 仅在依赖变化时更新的正文行模型
 */
export function useBodyData(
  options: UseBodyDataOptions
): ComputedRef<BodyDataInfo> {
  // The root list and its striping do not change when only expanded keys do.
  // Reuse this 30k-entry projection across expand/collapse renders.
  let cachedPaginatedNodes: TmNode[] | undefined
  let cachedStriped: boolean | undefined
  let cachedPaginatedData: NormalRowRenderInfo[] | undefined
  let cachedHasChildren = false

  return computed(() => {
    const paginatedNodes = options.paginatedDataRef.value
    const striped = options.stripedRef.value
    let hasChildren = false
    let paginatedData: NormalRowRenderInfo[]
    if (
      paginatedNodes === cachedPaginatedNodes
      && striped === cachedStriped
      && cachedPaginatedData !== undefined
    ) {
      paginatedData = cachedPaginatedData
      hasChildren = cachedHasChildren
    }
    else {
      paginatedData = paginatedNodes.map((tmNode, index) => {
        if (!tmNode.isLeaf)
          hasChildren = true
        return {
          tmNode,
          key: tmNode.key,
          striped: striped && index % 2 === 1,
          index
        }
      })
      cachedPaginatedNodes = paginatedNodes
      cachedStriped = striped
      cachedPaginatedData = paginatedData
      cachedHasChildren = hasChildren
    }
    const expandedRowKeySet = new Set(options.expandedRowKeysRef.value)
    const flattenedTreeData = hasChildren
      ? flattenRows(paginatedData, expandedRowKeySet)
      : paginatedData
    const visibleRowNumberMap = new Map<RowKey, number>()
    flattenedTreeData.forEach((rowInfo, index) => {
      visibleRowNumberMap.set(rowInfo.key, index + 1)
    })
    let mergedData: RowRenderInfo[] = flattenedTreeData
    const summaryRows = options.summaryRowsRef.value
    const renderedTopSummaryRows: RowRenderInfo[] = summaryRows.top.map(
      row => ({
        isSummaryRow: true,
        key: `__n_summary_top__${String(row.key)}`,
        tmNode: { rawNode: row.cells, disabled: true },
        index: -1
      })
    )
    const renderedBottomSummaryRows: RowRenderInfo[] = summaryRows.bottom.map(
      row => ({
        isSummaryRow: true,
        key: `__n_summary_bottom__${String(row.key)}`,
        tmNode: { rawNode: row.cells, disabled: true },
        index: -1
      })
    )
    if (renderedTopSummaryRows.length || renderedBottomSummaryRows.length) {
      const renderedSummaryRows: RowRenderInfo[] = renderedBottomSummaryRows
      const dataWithTopSummary = renderedTopSummaryRows.length
        ? [...renderedTopSummaryRows, ...flattenedTreeData]
        : flattenedTreeData
      mergedData
        = renderedSummaryRows.length
          ? [...dataWithTopSummary, ...renderedSummaryRows]
          : dataWithTopSummary
    }
    const renderExpand = options.renderExpandRef.value
    const expandable = options.expandableRef.value
    const displayedData: RowRenderInfo[] = []
    mergedData.forEach((rowInfo) => {
      if (
        renderExpand
        && expandedRowKeySet.has(rowInfo.key)
        && (!expandable || expandable(rowInfo.tmNode.rawNode))
      ) {
        displayedData.push(rowInfo, {
          isExpandedRow: true,
          key: `${rowInfo.key}-expand`,
          tmNode: rowInfo.tmNode as TmNode,
          index: rowInfo.index
        })
      }
      else {
        displayedData.push(rowInfo)
      }
    })
    const rowIndexToKey: Record<number, RowKey> = {}
    paginatedNodes.forEach(({ key }, rowIndex) => {
      rowIndexToKey[rowIndex] = key
    })
    return {
      displayedData,
      hasChildren,
      paginatedData,
      rowDragEnabled: options.colsRef.value.some(
        ({ column }) => column.type === 'index' && !!column.draggable
      ),
      rowIndexToKey,
      visibleRowNumberMap
    }
  })
}
