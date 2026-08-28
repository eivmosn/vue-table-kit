import { FinweckTree } from './finweck-tree'

/**
 * 变长行高索引（核心修复）。
 *
 * 背景：vueuc 的 VirtualList 把 Fenwick 树塞进 `computed`，只要 `items`
 * 引用变化就 `new FinweckTree` + `forEach` 全量重建；而它的
 * `handleItemResize` 虽然用 `ft.add(index, delta)` 做了增量更新，最后却
 * `finweckTreeUpdateTrigger.value++` 触发下游样式重算——「增量更新」与
 * 「全量重建」混在一起，导致万行数据下滚动 / 编辑时反复 O(n) 重建。
 *
 * 本类把「结构变化」与「尺寸变化」显式分离：
 * - `rebuild`：仅在 items 结构性变化（增删 / 重排）时调用一次，整体重建树。
 * - `setSize`：某一行高度变化时调用，只做 Fenwick 增量 `add(delta)`，O(log n)。
 *
 * 不依赖任何框架，属于纯算法层，可被纵向 / 横向虚拟滚动共同复用。
 */

export class VariableHeightIndex {
  private readonly baseSize: number
  private readonly offsetByKey = new Map<string | number, number>()
  private tree: FinweckTree

  constructor(baseSize: number) {
    this.baseSize = baseSize
    // 空树占位；随后应通过 rebuild 建立真实索引。
    this.tree = new FinweckTree(0, baseSize)
  }

  get length(): number {
    return this.tree.length
  }

  /** 第 index 行的当前高度（不含本轮之后可能的增量）。 */
  getHeight(index: number): number {
    return this.tree.get(index)
  }

  /**
   * 用一组 items 整体重建索引。
   *
   * 会保留此前通过 setSize 记录到的「相对基线的偏移量」，因此 items 结构
   * 变化（如展开/折叠导致增删）后，已测量过的行高不会丢失。
   *
   * @param length items 数量
   * @param getKey 由索引取到该行的稳定标识，用于恢复历史偏移
   */
  rebuild(length: number, getKey: (index: number) => string | number): void {
    const tree = new FinweckTree(length, this.baseSize)
    const deltas = Array.from({ length }).fill(0) as number[]
    const activeKeys = new Set<string | number>()
    for (let index = 0; index < length; index++) {
      const key = getKey(index)
      activeKeys.add(key)
      const offset = this.offsetByKey.get(key)
      if (offset !== undefined)
        deltas[index] = offset
    }
    // Do not retain measurements for rows that have permanently left the
    // list; otherwise repeated insert/remove operations leak memory.
    for (const key of this.offsetByKey.keys()) {
      if (!activeKeys.has(key))
        this.offsetByKey.delete(key)
    }
    tree.rebuild(deltas)
    this.tree = tree
  }

  /**
   * 设置第 index 行的实际高度。内部换算成 Fenwick 增量，只做 O(log n) 更新，
   * 绝不触发整棵树重建。
   *
   * @returns 该行高度的变化量（新高度 - 旧高度），未变化时返回 0。
   */
  setHeight(index: number, height: number): number {
    const previous = this.getHeight(index)
    const delta = height - previous
    if (delta === 0)
      return 0
    this.tree.add(index, delta)
    return delta
  }

  /**
   * 清空全部已测量的行高偏移。
   *
   * 列宽拖拽这类「布局级」变化会让所有行的换行/高度系统性失效，此时保留旧
   * 偏移反而会污染后续 rebuild（同一行内容在 40px 与 400px 列宽下高度不同）。
   * 调用后需配合 rebuild 回到基础行高，再由 ResizeObserver 逐步重新精确。
   */
  clearOffsets(): void {
    this.offsetByKey.clear()
  }

  /**
   * 记录某 key 相对基线的偏移量（供 rebuild 时恢复）。与 vueuc 的
   * keyToHeightOffset 等价，但尺寸变化通过 setHeight 即时增量更新，
   * 不再依赖「先记 offset、再整体重建」的流程。
   */
  recordOffset(key: string | number, height: number): void {
    const offset = height - this.baseSize
    if (offset === 0)
      this.offsetByKey.delete(key)
    else
      this.offsetByKey.set(key, offset)
  }

  /** 第 index 行的累计偏移（该行顶部相对内容顶部的像素位置）。 */
  offsetOf(index: number): number {
    return this.tree.sum(index)
  }

  /** 全部行的累计高度。 */
  total(): number {
    return this.tree.sum()
  }

  /**
   * 由内容区偏移量换算起始行索引（scrollTop -> 第一可见行）。
   */
  indexAt(offset: number): number {
    return this.tree.getBound(offset)
  }
}
