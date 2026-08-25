import type { ComputedRef, Ref } from 'vue'
import type {
  CreateSummary,
  InternalRowData,
  SummaryRowData,
  TmNode
} from '../interface'
import { computed } from 'vue'

interface UseTableSummaryOptions {
  paginatedDataRef: Ref<TmNode[]>
  rawPaginatedDataRef: Ref<InternalRowData[]>
  summaryRef: Ref<CreateSummary | undefined>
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
 * 将单行或多行 summary 返回值统一转换为数组。
 *
 * @param summary - 当前 summary 生成函数
 * @param pageData - 当前分页根节点数据
 * @param treeNodes - 当前分页过滤排序后的树节点
 * @returns 规范化后的多行汇总数据
 */
function resolveSummaryRows(
  summary: CreateSummary,
  pageData: InternalRowData[],
  treeNodes: TmNode[]
): SummaryRowData[] {
  if (!pageData.length)
    return []
  const rows = summary(pageData, {
    flattenedData: flattenSummaryData(treeNodes)
  })
  return Array.isArray(rows) ? rows : [rows]
}

/**
 * 创建只在数据或 summary 配置变化时重新计算的汇总行。
 *
 * @param options - summary、分页数据和树节点引用
 * @returns 规范化后的响应式汇总行
 */
export function useTableSummary(
  options: UseTableSummaryOptions
): ComputedRef<SummaryRowData[]> {
  return computed(() => {
    const summary = options.summaryRef.value
    if (!summary)
      return []
    return resolveSummaryRows(
      summary,
      options.rawPaginatedDataRef.value,
      options.paginatedDataRef.value
    )
  })
}
