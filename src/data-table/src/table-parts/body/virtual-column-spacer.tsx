import type { VNode } from 'vue'
import { h } from 'vue'

/**
 * 渲染横向虚拟窗口两侧的原生表格占位单元格。
 *
 * @param clsPrefix - 当前组件类名前缀
 * @param key - 占位单元格的稳定键
 * @param colSpan - 被省略的叶子列数量
 * @returns 占位单元格节点；没有需要占位时返回 null
 */
export function renderVirtualColumnSpacer(
  clsPrefix: string,
  key: string,
  colSpan: number
): VNode | null {
  if (colSpan <= 0)
    return null
  return h('td', {
    key,
    'aria-hidden': 'true',
    class: `${clsPrefix}-data-table-td--virtual-spacer`,
    colspan: colSpan
  })
}
