import { describe, expect, it } from 'vitest'
import { FinweckTree } from '../src/virtualization/core/finweck-tree'
import { VariableHeightIndex } from '../src/virtualization/core/variable-height'

/**
 * FinweckTree / VariableHeightIndex 的对拍测试。
 *
 * 核心目标：验证变长行高索引的「增量更新」与「朴素逐项累加」结果完全一致，
 * 即：任何时刻多次 setHeight 增量更新后，offset 累计、scrollTop->行号换算
 * 与朴素 O(n) 实现等价——但更新时间是 O(log n) 而非 O(n)。
 */

/** 朴素参考实现：直接维护高度数组。 */
function naiveOffsets(heights: number[]): number[] {
  const offsets: number[] = [0]
  for (let i = 0; i < heights.length; i++)
    offsets.push(offsets[i] + heights[i])
  return offsets
}

/** 朴素 scrollTop -> 起始行索引（与 Fenwick.getBound 语义对齐）。 */
function naiveIndexAt(offsets: number[], scrollTop: number): number {
  let count = 0
  while (count < offsets.length - 1 && offsets[count + 1] <= scrollTop)
    count++
  return count
}

describe('finweck tree', () => {
  it('构造后全为基线值', () => {
    const tree = new FinweckTree(5, 10)
    for (let i = 0; i < 5; i++)
      expect(tree.get(i)).toBe(10)
    expect(tree.sum()).toBe(50)
  })

  it('add 增量后 sum/get 与朴素结果一致', () => {
    const tree = new FinweckTree(6, 0)
    const heights = [3, 1, 4, 1, 5, 9]
    heights.forEach((h, i) => tree.add(i, h))

    const offsets = naiveOffsets(heights)
    for (let i = 0; i <= 6; i++)
      expect(tree.sum(i)).toBe(offsets[i])
    heights.forEach((h, i) => expect(tree.get(i)).toBe(h))
  })

  it('getBound 与朴素 scrollTop->行号 一致', () => {
    const tree = new FinweckTree(6, 0)
    const heights = [3, 1, 4, 1, 5, 9]
    heights.forEach((h, i) => tree.add(i, h))
    const offsets = naiveOffsets(heights)

    for (let t = 0; t <= 30; t++)
      expect(tree.getBound(t)).toBe(naiveIndexAt(offsets, t))
  })

  it('基线非零时 sum 正确合成基线 + 增量', () => {
    const tree = new FinweckTree(4, 10)
    tree.add(1, 5) // 第二行高度变 15
    expect(tree.get(0)).toBe(10)
    expect(tree.get(1)).toBe(15)
    expect(tree.sum()).toBe(45) // 10 + 15 + 10 + 10
    expect(tree.sum(2)).toBe(25) // 10 + 15
  })
})

describe('variable height index 增量 vs 朴素对拍', () => {
  it('随机增量 setHeight 后，offset/sum 始终与朴素一致', () => {
    const n = 1000
    const base = 20
    const index = new VariableHeightIndex(base)
    const items = Array.from({ length: n }, (_, i) => ({ key: i }))
    index.rebuild(items.length, i => items[i].key)

    // 朴素高度数组，初始全为 base
    const heights = Array.from({ length: n }).fill(base) as number[]

    // 用确定性伪随机，避免测试不稳定
    let seed = 42
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF
      return seed / 0x7FFFFFFF
    }

    for (let step = 0; step < 500; step++) {
      const i = Math.floor(rand() * n)
      const h = base + Math.floor(rand() * 200)
      index.setHeight(i, h)
      heights[i] = h
    }

    const offsets = naiveOffsets(heights)
    // 随机抽查一些 offset
    expect(index.total()).toBeCloseTo(offsets[n], 6)
    for (let k = 0; k < 100; k++) {
      const i = Math.floor(rand() * (n + 1))
      expect(index.offsetOf(i)).toBeCloseTo(offsets[i], 6)
    }
    // 随机抽查 scrollTop->行号
    const total = offsets[n]
    for (let k = 0; k < 100; k++) {
      const t = rand() * total
      expect(index.indexAt(t)).toBe(naiveIndexAt(offsets, t))
    }
  })

  it('rebuild 保留已记录的偏移，结构变化后行高不丢失', () => {
    const index = new VariableHeightIndex(10)
    const initial = [{ key: 'a' }, { key: 'b' }, { key: 'c' }]
    index.rebuild(initial.length, i => initial[i].key)
    index.setHeight(1, 30) // b 行变 30
    index.recordOffset('b', 30)

    // 模拟展开/折叠导致 items 增删，但 b 仍在
    const next = [{ key: 'a' }, { key: 'b' }, { key: 'c' }, { key: 'd' }]
    index.rebuild(next.length, i => next[i].key)
    expect(index.getHeight(1)).toBe(30) // b 的行高被恢复
    expect(index.getHeight(3)).toBe(10) // 新行 d 为基线
    expect(index.total()).toBe(10 + 30 + 10 + 10)
  })

  it('setHeight 逐次增量等价于一次到位', () => {
    const index = new VariableHeightIndex(10)
    const items = [{ key: 0 }, { key: 1 }, { key: 2 }]
    index.rebuild(items.length, i => items[i].key)
    // 分三步把第 1 行从 10 调到 16
    index.setHeight(1, 12)
    index.setHeight(1, 16)
    index.setHeight(1, 14)
    expect(index.getHeight(1)).toBe(14)
    expect(index.total()).toBe(10 + 14 + 10)
  })
})
