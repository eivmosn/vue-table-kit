import { describe, expect, it } from 'vitest'
import { createTreeMate } from '../../tree/src'

/**
 * 展开/折叠性能基准：定位 3 万行展开时 1228ms 卡顿的环节。
 *
 * 在 node 环境直接测量链路中的核心算法耗时，不经过浏览器渲染层，
 * 用于区分「算法慢」还是「渲染慢」。
 */

const ROW_COUNT = 30000

interface PerfRow {
  id: number
  children?: PerfRow[]
  [key: string]: any
}

function makeRows(): PerfRow[] {
  const rows: PerfRow[] = []
  for (let i = 0; i < ROW_COUNT; i++) {
    const row: PerfRow = { id: i + 1 }
    for (let c = 0; c < 200; c++)
      row[`c${c}`] = `列${c}值${i % 97}`
    if (i < 3) {
      row.children = [1, 2].map(child => ({
        id: ROW_COUNT + (i + 1) * 100 + child,
        name: `子任务 ${i + 1}-${child}`
      }))
    }
    rows.push(row)
  }
  return rows
}

describe('展开性能基准', () => {
  it('测量 treemate 创建耗时', () => {
    const rows = makeRows()
    const t0 = performance.now()
    const tm = createTreeMate(rows, {
      ignoreEmptyChildren: true,
      getKey: (row: any) => row.id,
      getChildren: (row: any) => row.children
    })
    const tCreate = performance.now() - t0

    // 测量 flatten（use-body-data 的 flattenRows 逻辑）
    const t1 = performance.now()
    const expandedKeys = new Set<number | string>([1])
    const flat: any[] = []
    function traverse(nodes: any[]): void {
      nodes.forEach((node) => {
        flat.push(node)
        if (node.children && expandedKeys.has(node.key))
          traverse(node.children)
      })
    }
    traverse(tm.treeNodes)
    const tFlatten = performance.now() - t1

    // 测量 visibleRowNumberMap 建立
    const t2 = performance.now()
    const map = new Map()
    flat.forEach((row, index) => map.set(row.key, index + 1))
    const tMap = performance.now() - t2

    expect(tCreate).toBeLessThan(500)
    expect(tFlatten).toBeLessThan(100)
    expect(tMap).toBeLessThan(100)
  })

  it('测量 treemate 重建耗时（模拟展开后 data 引用不变）', () => {
    const rows = makeRows()
    const t0 = performance.now()
    // 展开后再建一次 treemate，模拟某些场景的重复创建
    const tm = createTreeMate(rows, {
      ignoreEmptyChildren: true,
      getKey: (row: any) => row.id,
      getChildren: (row: any) => row.children
    })
    const t1 = performance.now() - t0
    expect(t1).toBeLessThan(500)
    expect(tm.treeNodes.length).toBe(ROW_COUNT)
  })
})
