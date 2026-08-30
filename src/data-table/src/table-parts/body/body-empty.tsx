import type { CSSProperties, VNode } from 'vue'
import type { EmptyTheme } from '../../../../empty/styles'
import type { DataTableSlots } from '../../interface'
import { h } from 'vue'
import { resolveSlot } from '../../../../_utils'
import { Empty } from '../../../../empty'

/** 空状态节点渲染参数。 */
export interface BodyEmptyOptions {
  clsPrefix: string
  loading: boolean
  bodyStyle?: CSSProperties
  xScrollable: boolean
  slots: DataTableSlots
  theme: EmptyTheme
}

/**
 * 渲染表格正文空状态。
 *
 * @param options - 空状态样式、插槽和主题配置
 * @returns 空状态 VNode
 */
export function renderBodyEmpty(options: BodyEmptyOptions): VNode {
  const { clsPrefix, loading, bodyStyle, xScrollable, slots, theme } = options
  return (
    <div
      class={[`${clsPrefix}-data-table-empty`, loading && `${clsPrefix}-data-table-empty--hide`]}
      style={[
        bodyStyle,
        xScrollable ? 'position: sticky; left: 0; width: var(--i-scrollbar-current-width);' : undefined
      ]}
    >
      {resolveSlot(slots.empty, () => [<Empty theme={theme} />])}
    </div>
  )
}
