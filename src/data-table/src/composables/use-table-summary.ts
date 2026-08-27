import type { ComputedRef, Ref } from 'vue'
import type {
  CreateSummary,
  InternalRowData,
  SummaryRows,
  TmNode
} from '../interface'
import { computed } from 'vue'

interface UseTableSummaryOptions {
  tableDataRef: Ref<InternalRowData[]>
  paginatedDataRef: Ref<TmNode[]>
  summaryRef: Ref<CreateSummary | undefined>
}

export function createEmptySummaryRows(): SummaryRows {
  return { top: [], bottom: [], fixedTop: [], fixedBottom: [] }
}

/**
 * 递归展开当前分页树节点，汇总时包含尚未展开的子节点。
 *
 * @param nodes - 当前分页中的树节点
 * @returns 按树形顺序展开后的全部行数据
 */
function flattenSummaryData(nodes: TmNode[]): InternalRowData[] {
  const rows: InternalRowData[] = []

  /**
   * 深度优先收集当前层级及其子节点。
   *
   * @param currentNodes - 当前层级的树节点
   */
  function traverse(currentNodes: TmNode[]): void {
    currentNodes.forEach((node) => {
      rows.push(node.rawNode)
      if (node.children?.length)
        traverse(node.children)
    })
  }

  traverse(nodes)
  return rows
}

/**
 * 将 summary 返回的行按渲染位置分组。
 *
 * @param summary - 当前 summary 生成函数
 * @param tableData - 当前表格数据（当前数据集中的根节点）
 * @param treeNodes - 当前表格过滤排序后的树节点
 * @returns 按位置分组后的汇总数据
 */
function resolveSummaryRows(
  summary: CreateSummary,
  tableData: InternalRowData[],
  treeNodes: TmNode[]
): SummaryRows {
  const grouped = createEmptySummaryRows()
  if (!tableData.length)
    return grouped
  const rows = summary(tableData, {
    flattenedData: flattenSummaryData(treeNodes)
  })
  rows.forEach((row, index) => {
    const normalized = {
      ...row,
      key: row.key ?? `__n_summary__${index}`,
      position: row.position ?? 'bottom'
    }
    if (normalized.position === 'top')
      grouped.top.push(normalized)
    else if (normalized.position === 'fixed-top')
      grouped.fixedTop.push(normalized)
    else if (normalized.position === 'fixed-bottom')
      grouped.fixedBottom.push(normalized)
    else
      grouped.bottom.push(normalized)
  })
  return grouped
}

/**
 * 创建只在数据或 summary 配置变化时重新计算的汇总行。
 *
 * @param options - summary、分页数据和树节点引用
 * @returns 规范化后的响应式汇总行
 */
export function useTableSummary(
  options: UseTableSummaryOptions
): ComputedRef<SummaryRows> {
  return computed(() => {
    const summary = options.summaryRef.value
    if (!summary) {
      return createEmptySummaryRows()
    }
    return resolveSummaryRows(
      summary,
      options.tableDataRef.value,
      options.paginatedDataRef.value
    )
  })
}
