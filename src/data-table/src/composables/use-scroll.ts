import type { ComputedRef, Ref } from 'vue'
import type {
  ColumnKey,
  DataTableSetupProps,
  MainTableRef,
  TableColumn
} from '../interface'
import { beforeNextFrameOnce } from 'seemly'
import { computed, shallowRef, watch } from 'vue'
import { formatLength } from '../../../_utils'
import { getColKey } from '../utils/index'
import { resolveTableColumnWidth } from './use-scroll-x'

export function useScroll(
  props: DataTableSetupProps,
  {
    mainTableInstRef,
    mergedCurrentPageRef,
    bodyWidthRef,
    maxHeightRef,
    mergedTableLayoutRef,
    scrollXRef,
    getResizableWidth,
    leftFixedColumnsRef,
    rightFixedColumnsRef
  }: {
    maxHeightRef: Ref<string | number | undefined>
    bodyWidthRef: Ref<null | number>
    mainTableInstRef: Ref<MainTableRef | null>
    mergedCurrentPageRef: ComputedRef<number>
    mergedTableLayoutRef: Ref<'auto' | 'fixed'>
    scrollXRef: ComputedRef<string | number | undefined>
    getResizableWidth: (key: ColumnKey) => number | undefined
    leftFixedColumnsRef: ComputedRef<TableColumn[]>
    rightFixedColumnsRef: ComputedRef<TableColumn[]>
  }
) {
  const explicitlyScrollableRef = computed(
    () =>
      scrollXRef.value !== undefined
      || maxHeightRef.value !== undefined
      || props.flexHeight
  )
  const xScrollableRef = computed(() => {
    // For a basic table with auto layout whose content may overflow we will
    // make it scrollable, which differs from browser's native behavior.
    // For native behavior, see
    // https://developer.mozilla.org/en-US/docs/Web/CSS/table-layout
    const isBasicAutoLayout
      = !explicitlyScrollableRef.value && mergedTableLayoutRef.value === 'auto'
    return scrollXRef.value !== undefined || isBasicAutoLayout
  })

  let lastScrollLeft = 0
  const scrollPartRef = shallowRef<'head' | 'body' | undefined>()
  const leftActiveFixedColKeyRef = shallowRef<ColumnKey | null>(null)
  const leftActiveFixedChildrenColKeysRef = shallowRef<ColumnKey[]>([])
  const rightActiveFixedColKeyRef = shallowRef<ColumnKey | null>(null)
  const rightActiveFixedChildrenColKeysRef = shallowRef<ColumnKey[]>([])
  const bodyVerticalScrollAtBottomRef = shallowRef(false)
  // 数据区是否存在纵向溢出（内容高度超过可视高度）。
  const hasVerticalOverflowRef = shallowRef(false)
  // 无溢出时，内容底与容器底之间是否有空白。
  // flexHeight / minHeight 会把容器高度撑开，最后一行并不贴底，此时
  // last-row 的底部阴影需要保留；而 maxHeight 下内容恰好填满容器时
  // 最后一行贴住外框底边框，阴影与外框重叠需要隐藏。
  const hasBottomGapRef = shallowRef(false)

  const styleScrollXRef = computed(() => {
    return formatLength(scrollXRef.value)
  })
  const fixedColumnLeftMapRef = computed(() => {
    const columns: Record<
      ColumnKey,
      { start: number, end: number } | undefined
    > = {}
    let left = 0
    function traverse(cols: TableColumn[]): void {
      cols.forEach((col) => {
        const positionInfo = { start: left, end: 0 }
        columns[getColKey(col)] = positionInfo
        if ('children' in col) {
          traverse(col.children)
          positionInfo.end = left
        }
        else {
          const resizedWidth
            = 'key' in col ? getResizableWidth(col.key) : undefined
          left += resolveTableColumnWidth(col, resizedWidth)
          positionInfo.end = left
        }
      })
    }
    traverse(leftFixedColumnsRef.value)
    return columns
  })
  const fixedColumnRightMapRef = computed(() => {
    const columns: Record<
      ColumnKey,
      { start: number, end: number } | undefined
    > = {}
    let right = 0
    function traverse(cols: TableColumn[]): void {
      for (let i = cols.length - 1; i >= 0; --i) {
        const col = cols[i]
        const positionInfo = { start: right, end: 0 }
        columns[getColKey(col)] = positionInfo
        if ('children' in col) {
          traverse(col.children)
          positionInfo.end = right
        }
        else {
          const resizedWidth
            = 'key' in col ? getResizableWidth(col.key) : undefined
          right += resolveTableColumnWidth(col, resizedWidth)
          positionInfo.end = right
        }
      }
    }
    traverse(rightFixedColumnsRef.value)
    return columns
  })

  /**
   * 仅在固定列路径真正变化时替换响应式数组。
   *
   * @param targetRef - 当前固定列路径引用
   * @param nextKeys - 新计算出的固定列路径
   */
  function updateFixedChildrenKeys(
    targetRef: Ref<ColumnKey[]>,
    nextKeys: ColumnKey[]
  ): void {
    const currentKeys = targetRef.value
    if (
      currentKeys.length === nextKeys.length
      && currentKeys.every((key, index) => key === nextKeys[index])
    ) {
      return
    }
    targetRef.value = nextKeys
  }

  function deriveActiveLeftFixedColumn(): void {
    // target is header element
    const { value: leftFixedColumns } = leftFixedColumnsRef
    let leftWidth = 0
    const { value: fixedColumnLeftMap } = fixedColumnLeftMapRef
    let leftActiveFixedColKey: string | number | null = null
    for (let i = 0; i < leftFixedColumns.length; ++i) {
      const key = getColKey(leftFixedColumns[i])
      if (lastScrollLeft > (fixedColumnLeftMap[key]?.start || 0) - leftWidth) {
        leftActiveFixedColKey = key
        leftWidth = fixedColumnLeftMap[key]?.end || 0
      }
      else {
        break
      }
    }
    if (leftActiveFixedColKeyRef.value !== leftActiveFixedColKey)
      leftActiveFixedColKeyRef.value = leftActiveFixedColKey
  }
  function deriveActiveLeftFixedChildrenColumns(): void {
    const nextKeys: ColumnKey[] = []
    let activeLeftFixedColumn = props.columns.find(
      col => getColKey(col) === leftActiveFixedColKeyRef.value
    )
    while (activeLeftFixedColumn && 'children' in activeLeftFixedColumn) {
      const length: number = activeLeftFixedColumn.children.length
      if (length === 0)
        break
      const nextActiveLeftFixedColumn
        = activeLeftFixedColumn.children[length - 1]
      nextKeys.push(getColKey(nextActiveLeftFixedColumn))
      activeLeftFixedColumn = nextActiveLeftFixedColumn
    }
    updateFixedChildrenKeys(leftActiveFixedChildrenColKeysRef, nextKeys)
  }
  function deriveActiveRightFixedColumn(): void {
    // target is header element
    const { value: rightFixedColumns } = rightFixedColumnsRef
    const scrollWidth = Number(scrollXRef.value)
    const { value: tableWidth } = bodyWidthRef
    if (tableWidth === null)
      return
    let rightWidth = 0
    let rightActiveFixedColKey: string | number | null = null
    const { value: fixedColumnRightMap } = fixedColumnRightMapRef
    for (let i = rightFixedColumns.length - 1; i >= 0; --i) {
      const key = getColKey(rightFixedColumns[i])
      if (
        Math.round(
          lastScrollLeft
          + (fixedColumnRightMap[key]?.start || 0)
          + tableWidth
          - rightWidth
        ) < scrollWidth
      ) {
        rightActiveFixedColKey = key
        rightWidth = fixedColumnRightMap[key]?.end || 0
      }
      else {
        break
      }
    }
    if (rightActiveFixedColKeyRef.value !== rightActiveFixedColKey)
      rightActiveFixedColKeyRef.value = rightActiveFixedColKey
  }
  function deriveActiveRightFixedChildrenColumns(): void {
    const nextKeys: ColumnKey[] = []
    let activeRightFixedColumn = props.columns.find(
      col => getColKey(col) === rightActiveFixedColKeyRef.value
    )
    while (
      activeRightFixedColumn
      && 'children' in activeRightFixedColumn
      && activeRightFixedColumn.children.length
    ) {
      const nextActiveRightFixedColumn = activeRightFixedColumn.children[0]
      nextKeys.push(getColKey(nextActiveRightFixedColumn))
      activeRightFixedColumn = nextActiveRightFixedColumn
    }
    updateFixedChildrenKeys(rightActiveFixedChildrenColKeysRef, nextKeys)
  }

  function getScrollElements(): {
    header: HTMLElement | null
    body: HTMLElement | null
    summary: HTMLElement[]
  } {
    const header = mainTableInstRef.value
      ? mainTableInstRef.value.getHeaderElement()
      : null
    const body = mainTableInstRef.value
      ? mainTableInstRef.value.getBodyElement()
      : null
    const summary = mainTableInstRef.value
      ? mainTableInstRef.value.getSummaryElements()
      : []
    return {
      header,
      body,
      summary
    }
  }
  function scrollMainTableBodyToTop(): void {
    const { body } = getScrollElements()
    if (body) {
      body.scrollTop = 0
      syncBodyVerticalScrollState(body)
    }
  }

  /**
   * 根据纵向滚动指标同步表格是否已滚动到底部。
   *
   * @param body - 表格数据区的滚动容器
   */
  function syncBodyVerticalScrollState(body: HTMLElement): void {
    const hasVerticalOverflow = body.scrollHeight > body.clientHeight + 1
    hasVerticalOverflowRef.value = hasVerticalOverflow
    // 无滚动时判断内容底与容器底之间是否有空白：
    // minHeight 会同时作用在容器上（min-height: inherit），scrollHeight 被
    // 撑到与 clientHeight 相等而失真，因此改用内容元素自身的高度判断。
    const contentElement = body.firstElementChild as HTMLElement | null
    const contentHeight
      = contentElement !== null
        ? contentElement.offsetHeight
        : body.scrollHeight
    hasBottomGapRef.value
      = !hasVerticalOverflow && contentHeight < body.clientHeight - 1
    bodyVerticalScrollAtBottomRef.value
      = hasVerticalOverflow
        && body.scrollTop + body.clientHeight >= body.scrollHeight - 1
  }

  // 纵向滚动到底的「上升沿」触发 onScrollBottom：只在从未到底跃迁到到底时触发
  // 一次。已到底后，横向滚动仅改变 scrollLeft，scrollTop 不变，syncBodyVerticalScrollState
  // 仍写入 true，shallowRef 值相等 -> watch 不触发，因此不会重复回调。
  watch(bodyVerticalScrollAtBottomRef, (atBottom) => {
    if (atBottom)
      props.onScrollBottom?.()
  })

  function handleTableHeaderScroll(): void {
    if (scrollPartRef.value !== 'body') {
      beforeNextFrameOnce(syncScrollState)
    }
    else {
      scrollPartRef.value = undefined
    }
  }
  function handleTableBodyScroll(e: Event): void {
    const { body } = getScrollElements()
    if (body)
      syncBodyVerticalScrollState(body)
    props.onScroll?.(e)
    if (scrollPartRef.value === 'head') {
      scrollPartRef.value = undefined
      return
    }
    if (body && body.scrollLeft !== lastScrollLeft) {
      beforeNextFrameOnce(syncScrollState)
    }
  }
  function syncScrollState(): void {
    // We can't simply use props.scrollX to determine whether the table has
    // need to be sync since user may set column width for each column.
    // Just let it be, the scroll listener won't be triggered for a basic table.
    const { header, body, summary } = getScrollElements()
    if (!body)
      return
    syncBodyVerticalScrollState(body)
    if (header) {
      // we need to deal with overscroll
      const directionHead = lastScrollLeft - header.scrollLeft
      scrollPartRef.value = directionHead !== 0 ? 'head' : 'body'
      if (scrollPartRef.value === 'head') {
        lastScrollLeft = header.scrollLeft
        if (body.scrollLeft !== lastScrollLeft)
          body.scrollLeft = lastScrollLeft
      }
      else {
        lastScrollLeft = body.scrollLeft
        if (header.scrollLeft !== lastScrollLeft)
          header.scrollLeft = lastScrollLeft
      }
    }
    else {
      lastScrollLeft = body.scrollLeft
    }
    summary.forEach((element) => {
      if (element.scrollLeft !== lastScrollLeft)
        element.scrollLeft = lastScrollLeft
    })
    const { value: tableWidth } = bodyWidthRef
    if (tableWidth === null)
      return
    deriveActiveLeftFixedColumn()
    deriveActiveLeftFixedChildrenColumns()
    deriveActiveRightFixedColumn()
    deriveActiveRightFixedChildrenColumns()
  }
  function setHeaderScrollLeft(left: number): void {
    const { body, header, summary } = getScrollElements()
    if (header && header.scrollLeft !== left)
      header.scrollLeft = left
    if (body && body.scrollLeft !== left)
      body.scrollLeft = left
    summary.forEach((element) => {
      if (element.scrollLeft !== left)
        element.scrollLeft = left
    })
    syncScrollState()
  }
  watch(mergedCurrentPageRef, () => {
    scrollMainTableBodyToTop()
  })
  return {
    styleScrollXRef,
    fixedColumnLeftMapRef,
    fixedColumnRightMapRef,
    leftFixedColumnsRef,
    rightFixedColumnsRef,
    leftActiveFixedColKeyRef,
    leftActiveFixedChildrenColKeysRef,
    rightActiveFixedColKeyRef,
    rightActiveFixedChildrenColKeysRef,
    syncScrollState,
    handleTableBodyScroll,
    handleTableHeaderScroll,
    setHeaderScrollLeft,
    explicitlyScrollableRef,
    xScrollableRef,
    bodyVerticalScrollAtBottomRef,
    hasVerticalOverflowRef,
    hasBottomGapRef
  }
}
