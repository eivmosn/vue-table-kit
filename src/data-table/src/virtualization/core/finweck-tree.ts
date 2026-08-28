/**
 * Fenwick 树（树状数组）。
 *
 * 用于维护「变长行高」场景下的前缀和，支撑两个核心操作：
 * - `sum(i)`：前 i 项的累计值（如行高累计 -> 像素偏移）
 * - `getBound(threshold)`：累计值首次超过 threshold 的项索引（如 scrollTop -> 行号）
 *
 * 单项更新与求值均为 O(log n)，远优于朴素逐项累加的 O(n)。
 *
 * 与上游 vueuc 的 FinweckTree 算法一致，仅做了命名与注释整理；
 * 该实现本身不含任何框架依赖，属于纯算法层。
 */

function lowBit(n: number): number {
  return n & -n
}

export class FinweckTree {
  /** 元素个数 */
  readonly length: number
  /** 基线（最小）值，所有元素实际值 = 基线 + 增量 */
  readonly baseline: number
  /** 树状数组，仅存储相对基线的增量部分 */
  private readonly tree: number[]

  /**
   * @param length 数组长度
   * @param baseline 所有元素的基线值；元素实际值 = baseline + 增量
   */
  constructor(length: number, baseline: number) {
    this.length = length
    this.baseline = baseline
    this.tree = Array.from({ length: length + 1 }).fill(0) as number[]
  }

  /**
   * 用每项相对基线的增量线性重建树。相比逐项 add 的 O(n log n)，
   * 该方法先写入叶值再累加父节点，整体为 O(n)。
   */
  rebuild(deltas: readonly number[]): void {
    if (deltas.length !== this.length)
      throw new Error('[FinweckTree.rebuild]: length mismatch.')
    const { tree, length } = this
    tree.fill(0)
    for (let index = 0; index < length; index++)
      tree[index + 1] = deltas[index] ?? 0
    for (let index = 1; index <= length; index++) {
      const parent = index + lowBit(index)
      if (parent <= length)
        tree[parent] += tree[index]
    }
  }

  /**
   * 给第 index 个元素（从 0 开始）增加 n。
   */
  add(index: number, n: number): void {
    if (n === 0)
      return
    const { length, tree } = this
    let i = index + 1
    while (i <= length) {
      tree[i] += n
      i += lowBit(i)
    }
  }

  /**
   * 读取第 index 个元素（从 0 开始）的实际值。
   */
  get(index: number): number {
    return this.sum(index + 1) - this.sum(index)
  }

  /**
   * 求前 i 个元素的累计和。i 缺省时为全部元素之和。
   */
  sum(i: number = this.length): number {
    if (i <= 0)
      return 0
    const { tree, baseline, length } = this
    if (i > length)
      throw new Error('[FinweckTree.sum]: `i` is larger than length.')
    let ret = i * baseline
    let cursor = i
    while (cursor > 0) {
      ret += tree[cursor]
      cursor -= lowBit(cursor)
    }
    return ret
  }

  /**
   * 求「前 k 项之和 <= threshold」的最大 k。
   *
   * 用于把 scrollTop 这类累积偏移量换算成起始项索引。
   * 实现为对 sum 的二分查找，复杂度 O(log n * log n)。
   */
  getBound(threshold: number): number {
    // Fenwick lower-bound in O(log n). `tree` stores only deltas from the
    // baseline, so the candidate prefix is `next * baseline + deltaSum`.
    if (threshold < 0 || this.length === 0)
      return 0
    let index = 0
    let deltaSum = 0
    let bit = 1
    while ((bit << 1) <= this.length)
      bit <<= 1
    const { tree, baseline, length } = this
    while (bit !== 0) {
      const next = index + bit
      if (next <= length) {
        const candidate = next * baseline + deltaSum + tree[next]
        if (candidate <= threshold) {
          index = next
          deltaSum += tree[next]
        }
      }
      bit >>= 1
    }
    return index
  }
}
