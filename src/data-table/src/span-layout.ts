export type CellSpanPane = 'center' | 'left' | 'right'

export interface CellSpanSize {
  colSpan?: number
  rowSpan?: number
}

export interface CellSpanRange {
  readonly colEnd: number
  readonly colSpan: number
  readonly ownerColumnIndex: number
  readonly ownerRowIndex: number
  readonly rowEnd: number
  readonly rowSpan: number
}

export type CellSpanStateKind = 'covered' | 'owner' | 'row-continuation'

export interface CellSpanState {
  readonly kind: CellSpanStateKind
  readonly range: CellSpanRange
}

export interface CreateTableSpanLayoutOptions<Row, Column> {
  readonly columns: readonly Column[]
  readonly getCandidateColumnIndexes: (
    row: Row,
    rowIndex: number
  ) => readonly number[]
  readonly getColumnPane: (column: Column, columnIndex: number) => CellSpanPane
  readonly getRowGroup: (row: Row, rowIndex: number) => unknown
  readonly getSpan: (
    row: Row,
    rowIndex: number,
    column: Column,
    columnIndex: number
  ) => CellSpanSize | undefined
  readonly rows: readonly Row[]
}

export interface TableSpanLayout {
  readonly hasSpan: boolean
  readonly maxRowSpan: number
  getAdditionalOwnerColumnIndexes: (
    rowIndex: number,
    startColumnIndex: number,
    endColumnIndex: number
  ) => readonly number[]
  getCell: (rowIndex: number, columnIndex: number) => CellSpanState | undefined
}

/**
 * 将用户返回的合并数量转换为安全的正整数。
 *
 * @param value - 用户返回的原始合并数量
 * @returns 可用于 DOM 属性的有效合并数量
 */
function normalizeSpan(value: number | undefined): number {
  if (!Number.isFinite(value))
    return 1
  const finiteValue = value as number
  return Math.max(1, Math.floor(finiteValue))
}

/**
 * 获取指定行的单元格状态映射，并在首次写入时创建映射。
 *
 * @param rowStates - 全部行的稀疏单元格状态
 * @param rowIndex - 当前逻辑行索引
 * @returns 当前行可写入的状态映射
 */
function getOrCreateRowStates(
  rowStates: Array<Map<number, CellSpanState> | undefined>,
  rowIndex: number
): Map<number, CellSpanState> {
  const existing = rowStates[rowIndex]
  if (existing)
    return existing
  const created = new Map<number, CellSpanState>()
  rowStates[rowIndex] = created
  return created
}

/**
 * 获取指定行的合并矩形列表，并在首次写入时创建列表。
 *
 * @param rangesByRow - 按行建立的稀疏合并矩形索引
 * @param rowIndex - 当前逻辑行索引
 * @returns 当前行可写入的合并矩形列表
 */
function getOrCreateRowRanges(
  rangesByRow: Array<CellSpanRange[] | undefined>,
  rowIndex: number
): CellSpanRange[] {
  const existing = rangesByRow[rowIndex]
  if (existing)
    return existing
  const created: CellSpanRange[] = []
  rangesByRow[rowIndex] = created
  return created
}

/**
 * 判断目标矩形是否覆盖了已有合并单元格。
 *
 * @param rowStates - 全部行的稀疏单元格状态
 * @param rowStart - 矩形起始行
 * @param rowEnd - 矩形结束行，不包含该行
 * @param columnStart - 矩形起始列
 * @param columnEnd - 矩形结束列，不包含该列
 * @returns 是否与已有矩形发生冲突
 */
function hasSpanCollision(
  rowStates: Array<Map<number, CellSpanState> | undefined>,
  rowStart: number,
  rowEnd: number,
  columnStart: number,
  columnEnd: number
): boolean {
  for (let rowIndex = rowStart; rowIndex < rowEnd; rowIndex++) {
    const states = rowStates[rowIndex]
    if (!states)
      continue
    for (
      let columnIndex = columnStart;
      columnIndex < columnEnd;
      columnIndex++
    ) {
      if (states.has(columnIndex))
        return true
    }
  }
  return false
}

/**
 * 将一个有效合并矩形写入按行建立的稀疏索引。
 *
 * @param range - 已完成边界校验的合并矩形
 * @param rowStates - 全部行的稀疏单元格状态
 * @param rangesByRow - 按行建立的合并矩形索引
 */
function assignSpanRange(
  range: CellSpanRange,
  rowStates: Array<Map<number, CellSpanState> | undefined>,
  rangesByRow: Array<CellSpanRange[] | undefined>
): void {
  for (
    let rowIndex = range.ownerRowIndex;
    rowIndex < range.rowEnd;
    rowIndex++
  ) {
    if (range.colSpan > 1)
      getOrCreateRowRanges(rangesByRow, rowIndex).push(range)
    const states = getOrCreateRowStates(rowStates, rowIndex)
    for (
      let columnIndex = range.ownerColumnIndex;
      columnIndex < range.colEnd;
      columnIndex++
    ) {
      const kind: CellSpanStateKind
        = rowIndex === range.ownerRowIndex
          ? columnIndex === range.ownerColumnIndex
            ? 'owner'
            : 'covered'
          : columnIndex === range.ownerColumnIndex
            ? 'row-continuation'
            : 'covered'
      states.set(columnIndex, { kind, range })
    }
  }
}

/**
 * 创建与 Vue 和 DOM 无关的稀疏单元格合并布局。
 *
 * 算法只遍历声明了合并能力的候选列，复杂度与候选列数量和实际覆盖面积相关，
 * 不会为完整的行列笛卡尔积创建状态。固定列区域中的横向合并会安全降级，
 * 避免一个逻辑单元格同时进入固定区域和滚动区域。
 *
 * @param options - 行列数据、合并读取器及固定分区读取器
 * @returns 可供普通表格和虚拟表格共同查询的只读布局
 */
export function createTableSpanLayout<Row, Column>(
  options: CreateTableSpanLayoutOptions<Row, Column>
): TableSpanLayout {
  const { columns, rows } = options
  const rowStates: Array<Map<number, CellSpanState> | undefined> = Array.from({
    length: rows.length
  })
  const rangesByRow: Array<CellSpanRange[] | undefined> = Array.from({
    length: rows.length
  })
  let hasSpan = false
  let maxRowSpan = 1

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex]
    const rowGroup = options.getRowGroup(row, rowIndex)
    const candidateColumnIndexes = options.getCandidateColumnIndexes(
      row,
      rowIndex
    )

    for (const columnIndex of candidateColumnIndexes) {
      if (columnIndex < 0 || columnIndex >= columns.length)
        continue
      if (rowStates[rowIndex]?.has(columnIndex))
        continue

      const column = columns[columnIndex]
      const requestedSpan = options.getSpan(row, rowIndex, column, columnIndex)
      if (!requestedSpan)
        continue

      let rowSpan = normalizeSpan(requestedSpan.rowSpan)
      let colSpan = normalizeSpan(requestedSpan.colSpan)
      let rowEnd = Math.min(rows.length, rowIndex + rowSpan)
      let colEnd = Math.min(columns.length, columnIndex + colSpan)

      for (let offset = 1; rowIndex + offset < rowEnd; offset++) {
        const comparedRowIndex = rowIndex + offset
        if (
          !Object.is(
            options.getRowGroup(rows[comparedRowIndex], comparedRowIndex),
            rowGroup
          )
        ) {
          rowSpan = offset
          rowEnd = rowIndex + offset
          break
        }
      }

      const ownerPane = options.getColumnPane(column, columnIndex)
      if (colSpan > 1) {
        let crossesPane = ownerPane !== 'center'
        for (
          let comparedColumnIndex = columnIndex + 1;
          !crossesPane && comparedColumnIndex < colEnd;
          comparedColumnIndex++
        ) {
          crossesPane
            = options.getColumnPane(
              columns[comparedColumnIndex],
              comparedColumnIndex
            ) !== ownerPane
        }
        if (crossesPane) {
          colSpan = 1
          colEnd = columnIndex + 1
        }
      }

      if (rowSpan === 1 && colSpan === 1)
        continue
      if (hasSpanCollision(rowStates, rowIndex, rowEnd, columnIndex, colEnd)) {
        continue
      }

      const range: CellSpanRange = {
        colEnd,
        colSpan,
        ownerColumnIndex: columnIndex,
        ownerRowIndex: rowIndex,
        rowEnd,
        rowSpan
      }
      assignSpanRange(range, rowStates, rangesByRow)
      hasSpan = true
      maxRowSpan = Math.max(maxRowSpan, rowSpan)
    }
  }

  return {
    hasSpan,
    maxRowSpan,
    getAdditionalOwnerColumnIndexes(
      rowIndex: number,
      startColumnIndex: number,
      endColumnIndex: number
    ): readonly number[] {
      const ranges = rangesByRow[rowIndex]
      if (!ranges)
        return []
      const ownerIndexes = new Set<number>()
      ranges.forEach((range) => {
        const intersectsWindow
          = range.ownerColumnIndex <= endColumnIndex
            && range.colEnd > startColumnIndex
        const ownerOutsideWindow
          = range.ownerColumnIndex < startColumnIndex
            || range.ownerColumnIndex > endColumnIndex
        if (intersectsWindow && ownerOutsideWindow)
          ownerIndexes.add(range.ownerColumnIndex)
      })
      return [...ownerIndexes].sort((left, right) => left - right)
    },
    getCell(rowIndex: number, columnIndex: number): CellSpanState | undefined {
      return rowStates[rowIndex]?.get(columnIndex)
    }
  }
}
