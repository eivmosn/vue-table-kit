export interface VirtualColumnWindow<T> {
  columns: readonly T[]
  endIndex: number
  startIndex: number
}

export interface VirtualColumnLayout<T> {
  getColumnLeft: (index: number) => number
  leftFixedCount: number
  resolveWindow: (
    startIndex: number,
    endIndex: number
  ) => VirtualColumnWindow<T>
  rightFixedCount: number
  totalWidth: number
}

export interface VirtualColumnAccessors<T> {
  getFixed: (column: T) => 'left' | 'right' | false | undefined
  getWidth: (column: T) => number
}

/**
 * 将列索引限制在当前布局的有效范围内。
 *
 * @param index - 原始列索引
 * @param columnCount - 总列数
 * @returns 可安全访问的列索引
 */
function clampColumnIndex(index: number, columnCount: number): number {
  return Math.min(columnCount - 1, Math.max(0, index))
}

/**
 * 创建与框架无关的横向虚拟列布局。
 *
 * 同一个视口范围只构造一次可见列数组，后续所有可见行共享结果。
 * 列宽变化时由调用方使用新列数组创建新布局，避免复用旧偏移。
 *
 * @param columns - 已解析宽度的叶子列
 * @returns 横向列偏移和视口窗口解析器
 */
export function createVirtualColumnLayout<T>(
  columns: readonly T[],
  accessors: VirtualColumnAccessors<T>
): VirtualColumnLayout<T> {
  const columnCount = columns.length
  const columnLefts = new Float64Array(columnCount + 1)
  const fixedIndexes: number[] = []
  let leftFixedCount = 0
  let rightFixedCount = 0

  for (let index = 0; index < columnCount; index++) {
    const column = columns[index]
    const fixed = accessors.getFixed(column)
    columnLefts[index + 1] = columnLefts[index] + accessors.getWidth(column)
    if (fixed) {
      fixedIndexes.push(index)
      if (fixed === 'left')
        leftFixedCount++
      else if (fixed === 'right')
        rightFixedCount++
    }
  }

  let cachedStartIndex = -1
  let cachedEndIndex = -1
  let cachedWindow: VirtualColumnWindow<T> = {
    columns: [],
    startIndex: -1,
    endIndex: -1
  }

  /**
   * 获取指定列相对表格内容区的横向偏移。
   *
   * @param index - 叶子列索引
   * @returns 列左侧累计宽度
   */
  function getColumnLeft(index: number): number {
    if (index <= 0)
      return 0
    if (index >= columnLefts.length)
      return columnLefts[columnCount]
    return columnLefts[index]
  }

  /**
   * 解析视口内普通列和视口外固定列，并保持原始列顺序。
   *
   * @param rawStartIndex - 视口起始列索引
   * @param rawEndIndex - 视口结束列索引
   * @returns 可被所有可见行复用的列窗口
   */
  function resolveWindow(
    rawStartIndex: number,
    rawEndIndex: number
  ): VirtualColumnWindow<T> {
    if (!columnCount)
      return cachedWindow

    const startIndex = clampColumnIndex(rawStartIndex, columnCount)
    const endIndex = Math.max(
      startIndex,
      clampColumnIndex(rawEndIndex, columnCount)
    )
    if (startIndex === cachedStartIndex && endIndex === cachedEndIndex) {
      return cachedWindow
    }

    const visibleColumns: T[] = []
    for (const fixedIndex of fixedIndexes) {
      if (fixedIndex >= startIndex)
        break
      visibleColumns.push(columns[fixedIndex])
    }
    for (let index = startIndex; index <= endIndex; index++) {
      visibleColumns.push(columns[index])
    }
    for (const fixedIndex of fixedIndexes) {
      if (fixedIndex > endIndex)
        visibleColumns.push(columns[fixedIndex])
    }

    cachedStartIndex = startIndex
    cachedEndIndex = endIndex
    cachedWindow = {
      columns: visibleColumns,
      startIndex,
      endIndex
    }
    return cachedWindow
  }

  return {
    getColumnLeft,
    leftFixedCount,
    resolveWindow,
    rightFixedCount,
    totalWidth: columnLefts[columnCount]
  }
}
