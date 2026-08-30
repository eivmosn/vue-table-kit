import type { Ref } from 'vue'
import type { OnUpdateExpandedRowKeys, RowKey, TmNode } from '../interface'

/** 正文展开逻辑依赖。 */
export interface BodyExpandOptions {
  expandedRowKeysRef: Ref<RowKey[]>
  loadingKeySetRef: Ref<Set<RowKey>>
  onLoadRef: Ref<((row: Record<string, unknown>) => Promise<unknown>) | undefined>
  onUpdateExpandedRowKeys: OnUpdateExpandedRowKeys
}

/**
 * 创建正文展开/折叠处理函数。
 *
 * @param options - 展开状态、异步加载和更新回调
 * @returns 展开事件处理方法
 */
export function useBodyExpand(options: BodyExpandOptions) {
  /** 更新指定行的展开状态，并处理异步子节点加载。 */
  function handleUpdateExpanded(key: RowKey, tmNode: TmNode | null): void {
    if (options.loadingKeySetRef.value.has(key))
      return
    const currentKeys = options.expandedRowKeysRef.value
    const index = currentKeys.indexOf(key)
    const nextKeys = Array.from(currentKeys)
    if (~index) {
      nextKeys.splice(index, 1)
      options.onUpdateExpandedRowKeys(nextKeys)
      return
    }
    if (tmNode && !tmNode.isLeaf && !tmNode.shallowLoaded) {
      options.loadingKeySetRef.value.add(key)
      void options.onLoadRef.value?.(tmNode.rawNode).then(() => {
        const futureKeys = Array.from(options.expandedRowKeysRef.value)
        if (!futureKeys.includes(key))
          futureKeys.push(key)
        options.onUpdateExpandedRowKeys(futureKeys)
      }).finally(() => options.loadingKeySetRef.value.delete(key))
      return
    }
    nextKeys.push(key)
    options.onUpdateExpandedRowKeys(nextKeys)
  }

  return { handleUpdateExpanded }
}
