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
    let left = 0
    let right = this.length
    while (right > left) {
      const mid = Math.floor((left + right) / 2)
      const sumMid = this.sum(mid)
      if (sumMid > threshold) {
        right = mid
        continue
      }
      if (sumMid < threshold) {
        if (left === mid) {
          if (this.sum(left + 1) <= threshold)
            return left + 1
          return mid
        }
        left = mid
      }
      else {
        return mid
      }
    }
    return left
  }
}
