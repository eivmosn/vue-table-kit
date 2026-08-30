import type { ConditionalStyleRule, RowData } from '../src/interface'
import { describe, expect, it } from 'vitest'
import {
  insertRowAbove,
  insertRowBelow,
  insertTreeNodeAbove,
  insertTreeNodeBelow,
  moveRowDown,
  moveRowToBottom,
  moveRowToTop,
  moveRowUp,
  moveTreeNodeDown,
  moveTreeNodeToBottom,
  moveTreeNodeToTop,
  moveTreeNodeUp
} from '../src/row-drag/row-operations'
import { extractNumeric, getColumnValue, groupConditionalStyles, resolveConditionalStyle } from '../src/utils/index'

function flatData(): RowData[] {
  return [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
}

/**
 * 三层树：
 * 根层: A, B
 *   A 的子: a1, a2
 *     a2 的子: a2-1, a2-2
 *   B 的子: b1
 */
function treeData(): RowData[] {
  return [
    {
      id: 'A',
      children: [
        { id: 'a1', children: [] },
        {
          id: 'a2',
          children: [{ id: 'a2-1' }, { id: 'a2-2' }]
        }
      ]
    },
    {
      id: 'B',
      children: [{ id: 'b1' }]
    }
  ]
}

function ids(rows: RowData[]): string[] {
  return rows.map(r => r.id as string)
}

function childIds(rows: RowData[], path: number[], childrenKey = 'children'): string[] {
  let current = rows
  for (const idx of path)
    current = current[idx][childrenKey] as RowData[]
  return current.map(r => r.id as string)
}

describe('扁平数据行操作', () => {
  it('上移一行', () => {
    const data = flatData()
    const result = moveRowUp(data, 1)!
    expect(result[0].id).toBe(2)
    expect(result[1].id).toBe(1)
    // 无副作用
    expect(data[0].id).toBe(1)
    expect(data[1].id).toBe(2)
  })

  it('首行上移返回 null', () => {
    expect(moveRowUp(flatData(), 0)).toBeNull()
  })

  it('下移一行', () => {
    const result = moveRowDown(flatData(), 2)!
    expect(result[2].id).toBe(4)
    expect(result[3].id).toBe(3)
  })

  it('末行下移返回 null', () => {
    expect(moveRowDown(flatData(), 3)).toBeNull()
  })

  it('置顶', () => {
    const result = moveRowToTop(flatData(), 2)!
    expect(result[0].id).toBe(3)
  })

  it('已在首行置顶返回 null', () => {
    expect(moveRowToTop(flatData(), 0)).toBeNull()
  })

  it('置底', () => {
    const result = moveRowToBottom(flatData(), 1)!
    expect(result[3].id).toBe(2)
  })

  it('已在末行置底返回 null', () => {
    expect(moveRowToBottom(flatData(), 3)).toBeNull()
  })

  it('向上插入', () => {
    const result = insertRowAbove(flatData(), 1, { id: 100 })
    expect(result[1].id).toBe(100)
    expect(result.length).toBe(5)
  })

  it('向下插入', () => {
    const result = insertRowBelow(flatData(), 1, { id: 100 })
    expect(result[2].id).toBe(100)
    expect(result.length).toBe(5)
  })

  it('首行向上插入', () => {
    expect(insertRowAbove(flatData(), 0, { id: 100 })[0].id).toBe(100)
  })

  it('末行向下插入', () => {
    expect(insertRowBelow(flatData(), 3, { id: 100 })[4].id).toBe(100)
  })
})

describe('树形数据行操作（严格同层级）', () => {
  it('根层上移', () => {
    const result = moveTreeNodeUp(treeData(), [1], 'children')!
    expect(ids(result)).toEqual(['B', 'A'])
  })

  it('子层上移', () => {
    const result = moveTreeNodeUp(treeData(), [0, 1], 'children')!
    expect(childIds(result, [0])).toEqual(['a2', 'a1'])
  })

  it('首节点上移返回 null', () => {
    expect(moveTreeNodeUp(treeData(), [0], 'children')).toBeNull()
  })

  it('子层下移', () => {
    const result = moveTreeNodeDown(treeData(), [0, 0], 'children')!
    expect(childIds(result, [0])).toEqual(['a2', 'a1'])
  })

  it('末节点下移返回 null', () => {
    expect(moveTreeNodeDown(treeData(), [0, 1], 'children')).toBeNull()
  })

  it('深层置顶', () => {
    const result = moveTreeNodeToTop(treeData(), [0, 1, 1], 'children')!
    expect(childIds(result, [0, 1])).toEqual(['a2-2', 'a2-1'])
  })

  it('深层置底', () => {
    const result = moveTreeNodeToBottom(treeData(), [0, 1, 0], 'children')!
    expect(childIds(result, [0, 1])).toEqual(['a2-2', 'a2-1'])
  })

  it('子层向上插入', () => {
    const result = insertTreeNodeAbove(treeData(), [0, 0], 'children', { id: 'new' })!
    expect(childIds(result, [0])).toEqual(['new', 'a1', 'a2'])
  })

  it('子层向下插入', () => {
    const result = insertTreeNodeBelow(treeData(), [0, 0], 'children', { id: 'new' })!
    expect(childIds(result, [0])).toEqual(['a1', 'new', 'a2'])
  })

  it('根层插入', () => {
    const result = insertTreeNodeAbove(treeData(), [1], 'children', { id: 'new' })!
    expect(ids(result)).toEqual(['A', 'new', 'B'])
  })

  it('无副作用：不修改原数据', () => {
    const data = treeData()
    const before = JSON.stringify(data)
    moveTreeNodeUp(data, [1], 'children')
    moveTreeNodeDown(data, [0, 0], 'children')
    insertTreeNodeAbove(data, [0, 1], 'children', { id: 'x' })
    expect(JSON.stringify(data)).toBe(before)
  })

  it('移动保留完整子树', () => {
    const result = moveTreeNodeUp(treeData(), [1], 'children')!
    expect(childIds(result, [0])).toEqual(['b1'])
  })

  it('自定义 childrenKey', () => {
    const data: RowData[] = [
      { id: 'A', sub: [{ id: 'a1' }, { id: 'a2' }] },
      { id: 'B', sub: [] }
    ]
    const result = moveTreeNodeUp(data, [0, 1], 'sub')!
    expect((result[0].sub as RowData[]).map(r => r.id)).toEqual(['a2', 'a1'])
  })
})

describe('extractNumeric 数值提取', () => {
  it('number 原样返回', () => {
    expect(extractNumeric(97500)).toBe(97500)
    expect(extractNumeric(-3.14)).toBe(-3.14)
    expect(extractNumeric(0)).toBe(0)
  })

  it('含单个数字返回 number', () => {
    expect(extractNumeric('合计 ¥ 97,500')).toBe(97500)
    expect(extractNumeric('共 42 个')).toBe(42)
  })

  it('含多个数字返回数组', () => {
    expect(extractNumeric('第 3 行，共 10 行')).toEqual([3, 10])
    expect(extractNumeric('区间 -1 ~ 5.5')).toEqual([-1, 5.5])
    expect(extractNumeric('A1 B2 C3')).toEqual([1, 2, 3])
  })

  it('含负数和整数（单数字）', () => {
    expect(extractNumeric('-12 件')).toBe(-12)
  })

  it('纯文字无数字返回原值', () => {
    expect(extractNumeric('无数字')).toBe('无数字')
  })

  it('空字符串返回原值', () => {
    expect(extractNumeric('')).toBe('')
  })

  it('非字符串非数字类型原样返回', () => {
    expect(extractNumeric(null)).toBeNull()
    expect(extractNumeric(undefined)).toBeUndefined()
    expect(extractNumeric({ a: 1 })).toEqual({ a: 1 })
  })
})

describe('getColumnValue 列字段读取', () => {
  it('读取普通字段和数字字段', () => {
    const row = { name: 'Alice', 0: 'first' }
    expect(getColumnValue(row, 'name')).toBe('Alice')
    expect(getColumnValue(row, 0)).toBe('first')
  })

  it('读取点号和数组下标路径', () => {
    const row = {
      user: { profile: { name: 'Alice' } },
      items: [{ price: 12 }]
    }
    expect(getColumnValue(row, 'user.profile.name')).toBe('Alice')
    expect(getColumnValue(row, 'items[0].price')).toBe(12)
  })

  it('直接字段名优先于嵌套路径', () => {
    const row = {
      'user.name': 'literal',
      user: { name: 'nested' }
    }
    expect(getColumnValue(row, 'user.name')).toBe('literal')
  })

  it('中间节点为空或字段不存在时返回 undefined', () => {
    expect(getColumnValue({ user: null }, 'user.name')).toBeUndefined()
    expect(getColumnValue({}, 'user.name')).toBeUndefined()
  })
})

describe('resolveConditionalStyle 条件样式匹配', () => {
  it('无规则返回空对象', () => {
    expect(resolveConditionalStyle(undefined, { scope: 'cell' })).toEqual({})
    expect(resolveConditionalStyle([], { scope: 'cell' })).toEqual({})
  })

  it('scope 匹配命中，返回 style', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'cell', match: () => true, style: { color: 'red' } }
    ]
    expect(resolveConditionalStyle(rules, { scope: 'cell' })).toEqual({
      style: { color: 'red' }
    })
  })

  it('scope 不匹配跳过', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'row', match: () => true, style: { color: 'red' } }
    ]
    expect(resolveConditionalStyle(rules, { scope: 'cell' })).toEqual({})
  })

  it('columnKey 限定列，命中才生效', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'cell', columnKey: 'amount', match: () => true, style: { color: 'red' } }
    ]
    expect(
      resolveConditionalStyle(rules, { scope: 'cell', columnKey: 'amount' })
    ).toEqual({ style: { color: 'red' } })
    expect(
      resolveConditionalStyle(rules, { scope: 'cell', columnKey: 'name' })
    ).toEqual({})
  })

  it('match 返回 false 不命中', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'cell', match: () => false, style: { color: 'red' } }
    ]
    expect(resolveConditionalStyle(rules, { scope: 'cell' })).toEqual({})
  })

  it('match 可访问 context 的 value/rowData/columnKey', () => {
    const rules: ConditionalStyleRule[] = [
      {
        scope: 'cell',
        match: ctx => ctx.value > 5000,
        style: { backgroundColor: 'red' }
      }
    ]
    expect(
      resolveConditionalStyle(rules, { scope: 'cell', value: 5120 })
    ).toEqual({ style: { backgroundColor: 'red' } })
    expect(
      resolveConditionalStyle(rules, { scope: 'cell', value: 100 })
    ).toEqual({})
  })

  it('多个规则命中，style 浅合并后者覆盖，className 拼接', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'cell', match: () => true, style: { color: 'red', fontSize: '12px' }, className: 'a' },
      { scope: 'cell', match: () => true, style: { color: 'blue' }, className: 'b' }
    ]
    expect(resolveConditionalStyle(rules, { scope: 'cell' })).toEqual({
      className: 'a b',
      style: { color: 'blue', fontSize: '12px' }
    })
  })

  it('树形：level/isLeaf 可供 match 判断', () => {
    const rules: ConditionalStyleRule[] = [
      {
        scope: 'row',
        match: ctx => !ctx.isLeaf,
        style: { fontWeight: 'bold' }
      }
    ]
    expect(
      resolveConditionalStyle(rules, { scope: 'row', isLeaf: false, level: 0 })
    ).toEqual({ style: { fontWeight: 'bold' } })
    expect(
      resolveConditionalStyle(rules, { scope: 'row', isLeaf: true, level: 2 })
    ).toEqual({})
  })

  it('column 完整配置可供复杂逻辑使用', () => {
    const rules: ConditionalStyleRule[] = [
      {
        scope: 'cell',
        match: ctx => (ctx.column as any)?.align === 'right',
        style: { textAlign: 'right' }
      }
    ]
    expect(
      resolveConditionalStyle(rules, {
        scope: 'cell',
        column: { key: 'amount', align: 'right' } as any
      })
    ).toEqual({ style: { textAlign: 'right' } })
  })

  it('summary scope 匹配', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'summary', match: () => true, style: { color: 'green' } }
    ]
    expect(resolveConditionalStyle(rules, { scope: 'summary' })).toEqual({
      style: { color: 'green' }
    })
  })
})

describe('groupConditionalStyles 按 scope 预分组', () => {
  it('空/undefined 返回三组空数组', () => {
    expect(groupConditionalStyles(undefined)).toEqual({
      row: [],
      cell: [],
      summary: []
    })
    expect(groupConditionalStyles([])).toEqual({ row: [], cell: [], summary: [] })
  })

  it('按 scope 正确分组', () => {
    const rules: ConditionalStyleRule[] = [
      { scope: 'row', match: () => true },
      { scope: 'cell', match: () => true },
      { scope: 'cell', match: () => false },
      { scope: 'summary', match: () => true }
    ]
    const grouped = groupConditionalStyles(rules)
    expect(grouped.row).toHaveLength(1)
    expect(grouped.cell).toHaveLength(2)
    expect(grouped.summary).toHaveLength(1)
    // 保持原引用，无副作用
    expect(grouped.cell[0]).toBe(rules[1])
  })
})
