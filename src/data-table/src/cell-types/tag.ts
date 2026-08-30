import type { VNodeChild } from 'vue'
import type {
  DataTableCellTypeContext,
  DataTableTagItem,
  DataTableTagOptions,
  DataTableTagType
} from '../interface'
import { h } from 'vue'

function renderTagItem(
  item: DataTableTagItem,
  clsPrefix: string,
  key?: string | number
) {
  const type = isDataTableTagType(item.type) ? item.type : 'default'
  return h(
    'span',
    {
      key,
      class: [
        `${clsPrefix}-data-table-cell-tag`,
        `${clsPrefix}-data-table-cell-tag--${type}`,
        item.bordered === true
        && `${clsPrefix}-data-table-cell-tag--bordered`,
        `${clsPrefix}-data-table-cell-tags__item`
      ]
    },
    item.label ?? undefined
  )
}

/** 解析 tag 展示配置，不产生副作用。 */
export function renderTagCell<T>(
  context: DataTableCellTypeContext<T>,
  options: DataTableTagOptions<T> | undefined,
  clsPrefix: string
) {
  const resolved = options || {}
  const items = typeof resolved.items === 'function'
    ? resolved.items(context)
    : resolved.items
  if (items) {
    if (!items.length)
      return null
    return h(
      'span',
      { class: `${clsPrefix}-data-table-cell-tags` },
      items.map((item, index) => renderTagItem(item, clsPrefix, item.key ?? index))
    )
  }
  if (
    resolved.label === undefined
    && (context.value === null
      || context.value === undefined
      || context.value === ''
      || (Array.isArray(context.value) && context.value.length === 0))
  ) {
    return null
  }
  const label: VNodeChild = typeof resolved.label === 'function'
    ? resolved.label(context)
    : resolved.label ?? (context.value as VNodeChild)
  const type = typeof resolved.type === 'function'
    ? resolved.type(context)
    : resolved.type || 'default'
  const safeType = isDataTableTagType(type) ? type : 'default'
  return h('span', {
    class: [
      `${clsPrefix}-data-table-cell-tag`,
      `${clsPrefix}-data-table-cell-tag--${safeType}`,
      resolved.bordered === true
      && `${clsPrefix}-data-table-cell-tag--bordered`
    ]
  }, label ?? undefined)
}

export function isDataTableTagType(value: unknown): value is DataTableTagType {
  return value === 'default'
    || value === 'primary'
    || value === 'success'
    || value === 'warning'
    || value === 'error'
    || value === 'info'
}
