import type {
  CSSProperties,
  HTMLAttributes,
  PropType,
  VNode,
  VNodeChild
} from 'vue'
import type { ScrollbarInst } from '../../../_internal'
import type { RowRenderInfo } from '../composables/use-body-data'
import type { ColItem } from '../composables/use-group-header'
import type {
  DataTableAutoScrollOptions,
  MainTableBodyRef,
  RowData,
  RowKey,
  SummaryRowData,
  TableBaseColumn,
  TmNode
} from '../interface'
import type { VirtualListInst } from '../virtualization'
import { pxfy, repeat } from 'seemly'
import {
  computed,
  defineComponent,
  Fragment,
  h,
  inject,
  mergeProps,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch
} from 'vue'
import { Scrollbar } from '../../../_internal'
import { formatLength, resolveSlot, warn } from '../../../_utils'
import { Empty } from '../../../empty'
import { useBodyData } from '../composables/use-body-data'
import { useRowDrag } from '../composables/use-row-drag'
import { useTableEvents } from '../composables/use-table-events'
import { useTableSpanLayout } from '../composables/use-table-span'
import { dataTableInjectionKey } from '../interface'
import { createRowClassName, createTreeRowPath, getColumnValue, getSummaryCell, groupConditionalStyles, isShowLineColumn, resolveConditionalStyle } from '../utils'
import {
  getViewportStartIndex,
  notifyRowHeightChange,
  VirtualList,
  ResizeObserver as VResizeObserver
} from '../virtualization'
import RenderSafeCheckbox from './BodyCheckbox'
import RenderSafeRadio from './BodyRadio'
import { renderDataTableCell } from './Cell'
import ExpandTrigger from './ExpandTrigger'
import TableHeader from './Header'

// 复用空 props，避免每个单元格无事件时也创建新对象
const EMPTY_CELL_PROPS: HTMLAttributes = {}

/**
 * 渲染横向虚拟窗口两侧的原生表格占位单元格。
 *
 * @param clsPrefix - 当前组件类名前缀
 * @param key - 当前占位单元格标识
 * @param colSpan - 未进入虚拟窗口的叶子列数量
 * @returns 具有原生 colspan 语义的透明占位单元格
 */
function renderVirtualColumnSpacer(
  clsPrefix: string,
  key: string,
  colSpan: number
): VNode | null {
  if (colSpan <= 0)
    return null
  return (
    <td
      key={key}
      aria-hidden="true"
      class={`${clsPrefix}-data-table-td--virtual-spacer`}
      colspan={colSpan}
    />
  )
}

const VirtualListItemWrapper = defineComponent({
  props: {
    clsPrefix: {
      type: String,
      required: true
    },
    id: {
      type: String,
      required: true
    },
    cols: {
      type: Array as PropType<ColItem[]>,
      required: true
    },
    width: String,
    onMouseleave: Function as PropType<(e: MouseEvent) => void>,
    onMouseover: Function as PropType<(e: MouseEvent) => void>
  },
  render() {
    const { clsPrefix, id, cols, width, onMouseleave, onMouseover } = this
    return (
      <table
        style={{ minWidth: '100%', tableLayout: 'fixed', width }}
        class={`${clsPrefix}-data-table-table`}
        onMouseleave={onMouseleave}
        onMouseover={onMouseover}
      >
        <colgroup>
          {cols.map(col => (
            <col key={col.key} style={col.style}></col>
          ))}
        </colgroup>
        <tbody data-n-id={id} class={`${clsPrefix}-data-table-tbody`}>
          {this.$slots.default?.()}
        </tbody>
      </table>
    )
  }
})

export default defineComponent({
  name: 'DataTableBody',
  props: {
    onResize: Function as PropType<(e: ResizeObserverEntry) => void>,
    hasExternalHeader: Boolean,
    renderHeader: Boolean,
    flexHeight: Boolean,
    bodyStyle: Object as PropType<CSSProperties>
  },
  setup(props) {
    const {
      props: dataTableProps,
      slots: dataTableSlots,
      bodyWidthRef,
      mergedExpandedRowKeysRef,
      mergedClsPrefixRef,
      mergedThemeRef,
      scrollXRef,
      colsRef,
      virtualColumnLayoutRef,
      paginatedDataRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      mergedCurrentPageRef,
      rowClassNameRef,
      renderExpandRef,
      hoverKeyRef,
      summaryRowsRef,
      virtualScrollRef,
      virtualScrollXRef,
      heightForRowRef,
      minRowHeightRef,
      componentId,
      mergedTableLayoutRef,
      childTriggerColIndexRef,
      indentRef,
      rowPropsRef,
      stripedRef,
      loadingRef,
      onLoadRef,
      loadingKeySetRef,
      expandableRef,
      stickyExpandedRowsRef,
      renderExpandIconRef,
      treeMateRef,
      scrollbarPropsRef,
      setHeaderScrollLeft,
      doUpdateExpandedRowKeys,
      doUpdateData,
      handleTableBodyScroll,
      doCheck,
      doUncheck,
      renderCell,
      xScrollableRef,
      explicitlyScrollableRef,
      editModeRef,
      isEditingCell,
      isRowEditing,
      startCellEdit,
      startRowEdit,
      cancelEdit,
      registerFocusEl,
      showLineKeysSetRef
    } = inject(dataTableInjectionKey)!
    const editableRef = computed(() => dataTableProps.editable)
    const conditionalStylesRef = computed(() =>
      groupConditionalStyles(dataTableProps.conditionalStyles)
    )
    const scrollbarInstRef = ref<ScrollbarInst | null>(null)
    const virtualListRef = ref<VirtualListInst | null>(null)
    let virtualListContentResizeObserver: ResizeObserver | undefined
    const emptyElRef = ref<HTMLElement | null>(null)
    const emptyRef = computed(() => paginatedDataRef.value.length === 0)
    const shouldDisplayVirtualListRef = computed(
      () => virtualScrollRef.value && !emptyRef.value
    )

    // 列宽（横向布局）变化会让所有行文字换行、行高系统性失效。此时不能沿用
    // 旧的行高测量偏移，否则虚拟窗口会错位，出现「只渲染几行、下面空白」。
    // 用「叶子列宽指纹」感知横向布局变化，仅在列宽/列结构真正改变时触发。
    const columnLayoutFingerprintRef = computed(() => {
      let total = 0
      for (const col of colsRef.value)
        total += col.width
      return `${colsRef.value.length}:${total}`
    })
    watch(columnLayoutFingerprintRef, () => {
      if (shouldDisplayVirtualListRef.value)
        virtualListRef.value?.remeasure()
    })

    let lastSelectedKey: string | number = ''
    const mergedExpandedRowKeySetRef = computed(() => {
      return new Set(mergedExpandedRowKeysRef.value)
    })
    const bodyDataRef = useBodyData({
      colsRef,
      expandableRef,
      expandedRowKeysRef: mergedExpandedRowKeysRef,
      paginatedDataRef,
      renderExpandRef,
      stripedRef,
      summaryRowsRef
    })
    watch(
      bodyDataRef,
      () => {
        void nextTick(() => {
          if (shouldDisplayVirtualListRef.value) {
            scrollbarInstRef.value?.sync()
          }
          // 展开/折叠会改变内容高度，重算延伸线空白高度
          updateShowLineGap()
        })
      },
      { flush: 'post' }
    )
    watch(
      [virtualListRef, shouldDisplayVirtualListRef],
      () => {
        void nextTick(() => {
          virtualListContentResizeObserver?.disconnect()
          virtualListContentResizeObserver = undefined
          if (
            !shouldDisplayVirtualListRef.value
            || typeof ResizeObserver === 'undefined'
          ) {
            return
          }
          const content = virtualListRef.value?.itemsElRef
          if (!content)
            return
          virtualListContentResizeObserver = new ResizeObserver(() => {
            scrollbarInstRef.value?.sync()
          })
          virtualListContentResizeObserver.observe(content)
          scrollbarInstRef.value?.sync()
        })
      },
      { flush: 'post' }
    )
    onUnmounted(() => virtualListContentResizeObserver?.disconnect())

    const autoScrollOptionsRef = computed(() => {
      const value = dataTableProps.autoScroll
      if (!value)
        return null
      const options = value === true ? {} : value as DataTableAutoScrollOptions
      return {
        speed: Math.max(1, options.speed ?? 1200),
        scrollTop: Math.max(0, options.scrollTop ?? 40),
        loop: options.loop ?? false,
        hoverable: options.hoverable ?? true
      }
    })
    let autoScrollFrame: number | null = null
    let autoScrollLastTime = 0
    let autoScrollPaused = false
    let autoScrollLoopResetPending = false
    let autoScrollContainer: HTMLElement | null = null

    function removeAutoScrollHoverListeners(): void {
      if (!autoScrollContainer)
        return
      autoScrollContainer.removeEventListener('mouseenter', pauseAutoScroll)
      autoScrollContainer.removeEventListener('mouseleave', resumeAutoScroll)
      autoScrollContainer = null
    }
    function pauseAutoScroll(): void {
      autoScrollPaused = true
    }
    function resumeAutoScroll(): void {
      autoScrollPaused = false
    }
    function stopAutoScroll(): void {
      if (autoScrollFrame !== null) {
        cancelAnimationFrame(autoScrollFrame)
        autoScrollFrame = null
      }
      autoScrollLastTime = 0
      autoScrollLoopResetPending = false
      removeAutoScrollHoverListeners()
    }
    function runAutoScroll(now: number): void {
      const options = autoScrollOptionsRef.value
      const container = autoScrollContainer
      if (!options || !container) {
        stopAutoScroll()
        return
      }
      if (autoScrollLastTime === 0)
        autoScrollLastTime = now
      const elapsed = Math.min(100, now - autoScrollLastTime)
      autoScrollLastTime = now
      // Give the virtual list one paint cycle to reconcile its top window
      // after looping, otherwise the reset and the next movement can flash.
      if (autoScrollLoopResetPending) {
        autoScrollLoopResetPending = false
        autoScrollFrame = requestAnimationFrame(runAutoScroll)
        return
      }
      if (!autoScrollPaused && options.scrollTop > 0) {
        const maxScrollTop = container.scrollHeight - container.clientHeight
        if (maxScrollTop <= 0) {
          if (!options.loop) {
            stopAutoScroll()
            return
          }
        }
        else {
          // Interpolate the configured step over its interval so scrolling is
          // continuous instead of jumping once every `speed` milliseconds.
          const distance = options.scrollTop * elapsed / options.speed
          const nextScrollTop = container.scrollTop + distance
          if (nextScrollTop >= maxScrollTop) {
            if (options.loop) {
              container.scrollTop = 0
              autoScrollLoopResetPending = true
            }
            else {
              container.scrollTop = maxScrollTop
              stopAutoScroll()
              return
            }
          }
          else {
            container.scrollTop = nextScrollTop
          }
        }
      }
      autoScrollFrame = requestAnimationFrame(runAutoScroll)
    }
    function startAutoScroll(): void {
      stopAutoScroll()
      if (!autoScrollOptionsRef.value || typeof window === 'undefined')
        return
      const container = getScrollContainer()
      if (!container)
        return
      autoScrollContainer = container
      autoScrollPaused = false
      if (autoScrollOptionsRef.value.hoverable) {
        container.addEventListener('mouseenter', pauseAutoScroll)
        container.addEventListener('mouseleave', resumeAutoScroll)
      }
      autoScrollFrame = requestAnimationFrame(runAutoScroll)
    }
    watch(
      [autoScrollOptionsRef, scrollbarInstRef, shouldDisplayVirtualListRef],
      () => {
        void nextTick(startAutoScroll)
      },
      { deep: true, flush: 'post', immediate: true }
    )
    onMounted(() => {
      void nextTick(startAutoScroll)
    })
    onUnmounted(stopAutoScroll)

    // showLine 延伸线的空白高度：body 底部减内容底部，供末行伪元素延伸
    const showLineGapRef = ref(0)
    let showLineResizeObserver: ResizeObserver | undefined
    function updateShowLineGap(): void {
      if (!showLineKeysSetRef.value.size)
        return
      const container = getScrollContainer()
      const content = scrollbarInstRef.value?.contentRef
      if (!container || !content)
        return
      const gap = Math.max(0, container.clientHeight - content.offsetHeight)
      showLineGapRef.value = gap
    }
    watch(
      [scrollbarInstRef, () => showLineKeysSetRef.value.size],
      () => {
        void nextTick(() => {
          showLineResizeObserver?.disconnect()
          showLineResizeObserver = undefined
          // 无 showLine 列时不创建观察器，零开销
          if (!showLineKeysSetRef.value.size)
            return
          const container = getScrollContainer()
          const content = scrollbarInstRef.value?.contentRef
          if (!container || typeof ResizeObserver === 'undefined') {
            return
          }
          showLineResizeObserver = new ResizeObserver(updateShowLineGap)
          // 同时监听容器与内容：展开/折叠会改变内容高度，容器（minHeight/flexHeight）不变
          showLineResizeObserver.observe(container)
          if (content)
            showLineResizeObserver.observe(content)
          updateShowLineGap()
        })
      },
      { flush: 'post' }
    )
    onUnmounted(() => showLineResizeObserver?.disconnect())

    const spanLayoutRef = useTableSpanLayout(bodyDataRef, colsRef)
    function getRowInfo(key: RowKey): RowData | undefined {
      return treeMateRef.value.getNode(key)?.rawNode
    }
    function handleCheckboxUpdateChecked(
      tmNode: { key: RowKey },
      checked: boolean,
      shiftKey: boolean
    ): void {
      const rowInfo = getRowInfo(tmNode.key)
      if (!rowInfo) {
        warn('data-table', `fail to get row data with key ${tmNode.key}`)
        return
      }
      if (shiftKey) {
        const lastIndex = paginatedDataRef.value.findIndex(
          item => item.key === lastSelectedKey
        )
        if (lastIndex !== -1) {
          const currentIndex = paginatedDataRef.value.findIndex(
            item => item.key === tmNode.key
          )
          const start = Math.min(lastIndex, currentIndex)
          const end = Math.max(lastIndex, currentIndex)
          const rowKeysToCheck: RowKey[] = []
          paginatedDataRef.value.slice(start, end + 1).forEach((r) => {
            if (!r.disabled) {
              rowKeysToCheck.push(r.key)
            }
          })
          if (checked) {
            doCheck(rowKeysToCheck, false, rowInfo)
          }
          else {
            doUncheck(rowKeysToCheck, rowInfo)
          }
          lastSelectedKey = tmNode.key
          return
        }
      }
      if (checked) {
        doCheck(tmNode.key, false, rowInfo)
      }
      else {
        doUncheck(tmNode.key, rowInfo)
      }
      lastSelectedKey = tmNode.key
    }

    function handleRadioUpdateChecked(tmNode: { key: RowKey }): void {
      const rowInfo = getRowInfo(tmNode.key)
      if (!rowInfo) {
        warn('data-table', `fail to get row data with key ${tmNode.key}`)
        return
      }
      doCheck(tmNode.key, true, rowInfo)
    }

    function getScrollContainer(): HTMLElement | null {
      if (shouldDisplayVirtualListRef.value) {
        return virtualListContainer()
      }
      const { value } = scrollbarInstRef
      if (value)
        return value.containerRef
      return null
    }
    const { getRowDragProps, renderIndexCell } = useRowDrag({
      clsPrefixRef: mergedClsPrefixRef,
      getChildrenKey: () => dataTableProps.childrenKey,
      getData: () => dataTableProps.data,
      getExpandedRowKeys: () => mergedExpandedRowKeysRef.value,
      getIsTree: () => treeMateRef.value.maxLevel > 0,
      getScrollContainer,
      onUpdateData: doUpdateData,
      onUpdateExpandedRowKeys: doUpdateExpandedRowKeys,
      cancelEdit
    })
    const {
      getCellEventProps,
      getRowEventProps,
      hasCellEventsRef,
      hasRowEventsRef
    } = useTableEvents({
      props: dataTableProps,
      cancelEdit,
      getData: () => dataTableProps.data,
      onUpdateData: doUpdateData,
      childrenKey: dataTableProps.childrenKey
    })
    // For table row with children, tmNode is non-nullable
    // For table row is expandable but is not tree data, tmNode is null
    function handleUpdateExpanded(key: RowKey, tmNode: TmNode | null): void {
      if (loadingKeySetRef.value.has(key))
        return
      const { value: mergedExpandedRowKeys } = mergedExpandedRowKeysRef
      const index = mergedExpandedRowKeys.indexOf(key)
      const nextExpandedKeys = Array.from(mergedExpandedRowKeys)
      if (~index) {
        nextExpandedKeys.splice(index, 1)
        doUpdateExpandedRowKeys(nextExpandedKeys)
      }
      else {
        if (tmNode && !tmNode.isLeaf && !tmNode.shallowLoaded) {
          loadingKeySetRef.value.add(key)
          void onLoadRef
            .value?.(tmNode.rawNode)
            .then(() => {
              const { value: futureMergedExpandedRowKeys }
                = mergedExpandedRowKeysRef
              const futureNextExpandedKeys = Array.from(
                futureMergedExpandedRowKeys
              )
              const index = futureNextExpandedKeys.indexOf(key)
              if (!~index) {
                futureNextExpandedKeys.push(key)
              }
              doUpdateExpandedRowKeys(futureNextExpandedKeys)
            })
            .finally(() => {
              loadingKeySetRef.value.delete(key)
            })
        }
        else {
          nextExpandedKeys.push(key)
          doUpdateExpandedRowKeys(nextExpandedKeys)
        }
      }
    }
    function handleMouseleaveTable(): void {
      hoverKeyRef.value = null
    }
    /**
     * 通过表格级事件代理更新跨行单元格的悬浮行，避免每行创建监听函数。
     *
     * @param event - 表格根节点鼠标移入事件
     */
    function handleMouseoverTable(event: MouseEvent): void {
      if (!(event.target instanceof Element))
        return
      const row = event.target.closest<HTMLElement>('[data-n-row-index]')
      const rowIndex = Number(row?.dataset.nRowIndex)
      if (!Number.isInteger(rowIndex))
        return
      hoverKeyRef.value = bodyDataRef.value.displayedData[rowIndex]?.key ?? null
    }
    function virtualListContainer(): HTMLElement | null {
      const { value } = virtualListRef
      return value?.listElRef || null
    }
    function virtualListContent(): HTMLElement | null {
      const { value } = virtualListRef
      return value?.itemsElRef || null
    }
    function handleVirtualListScroll(e: Event): void {
      handleTableBodyScroll(e)
      scrollbarInstRef.value?.sync()
    }
    function handleVirtualListResize(e: ResizeObserverEntry): void {
      const { onResize } = props
      if (onResize)
        onResize(e)
      scrollbarInstRef.value?.sync()
    }
    /**
     * 根据数据行标识仅重新测量当前可见行高度。
     *
     * @param rowKey - 需要重新测量的行标识
     */
    function syncRowHeight(rowKey: RowKey): void {
      const virtualList = virtualListRef.value
      if (!virtualList || heightForRowRef.value !== undefined)
        return
      const bodyData = bodyDataRef.value
      let rowIndex = (bodyData.visibleRowNumberMap.get(rowKey) ?? 0) - 1
      if (bodyData.displayedData[rowIndex]?.key !== rowKey) {
        rowIndex = bodyData.displayedData.findIndex(row => row.key === rowKey)
      }
      if (rowIndex < 0)
        return
      const rowElement = virtualList.itemsElRef?.querySelector<HTMLElement>(
        `[data-n-row-index="${rowIndex}"]`
      )
      if (rowElement)
        notifyRowHeightChange(virtualList, rowKey, rowElement)
    }
    const exposedMethods: MainTableBodyRef = {
      getScrollContainer,
      syncRowHeight,
      scrollTo(arg0: any, arg1?: any) {
        if (virtualScrollRef.value) {
          virtualListRef.value?.scrollTo(arg0, arg1)
        }
        else {
          scrollbarInstRef.value?.scrollTo(arg0, arg1)
        }
      }
    }
    return {
      bodyWidth: bodyWidthRef,
      dataTableSlots,
      componentId,
      scrollbarInstRef,
      virtualListRef,
      emptyElRef,
      mergedClsPrefix: mergedClsPrefixRef,
      mergedTheme: mergedThemeRef,
      scrollX: scrollXRef,
      cols: colsRef,
      virtualColumnLayout: virtualColumnLayoutRef,
      loading: loadingRef,
      shouldDisplayVirtualList: shouldDisplayVirtualListRef,
      empty: emptyRef,
      bodyData: bodyDataRef,
      spanLayout: spanLayoutRef,
      fixedColumnLeftMap: fixedColumnLeftMapRef,
      fixedColumnRightMap: fixedColumnRightMapRef,
      currentPage: mergedCurrentPageRef,
      rowClassName: rowClassNameRef,
      renderExpand: renderExpandRef,
      mergedExpandedRowKeySet: mergedExpandedRowKeySetRef,
      hoverKey: hoverKeyRef,
      virtualScroll: virtualScrollRef,
      virtualScrollX: virtualScrollXRef,
      heightForRow: heightForRowRef,
      minRowHeight: minRowHeightRef,
      mergedTableLayout: mergedTableLayoutRef,
      childTriggerColIndex: childTriggerColIndexRef,
      indent: indentRef,
      rowProps: rowPropsRef,
      loadingKeySet: loadingKeySetRef,
      stickyExpandedRows: stickyExpandedRowsRef,
      renderExpandIcon: renderExpandIconRef,
      scrollbarProps: scrollbarPropsRef,
      setHeaderScrollLeft,
      handleVirtualListScroll,
      handleVirtualListResize,
      handleMouseleaveTable,
      handleMouseoverTable,
      virtualListContainer,
      virtualListContent,
      handleTableBodyScroll,
      handleCheckboxUpdateChecked,
      handleRadioUpdateChecked,
      handleUpdateExpanded,
      getRowDragProps,
      getRowEventProps,
      getCellEventProps,
      hasCellEvents: hasCellEventsRef,
      hasRowEvents: hasRowEventsRef,
      renderIndexCell,
      renderCell,
      explicitlyScrollable: explicitlyScrollableRef,
      xScrollable: xScrollableRef,
      editModeRef,
      isEditingCell,
      isRowEditing,
      startCellEdit,
      startRowEdit,
      cancelEdit,
      registerFocusEl,
      showLineKeysSetRef,
      showLineGap: showLineGapRef,
      editable: editableRef,
      conditionalStyles: conditionalStylesRef,
      ...exposedMethods
    }
  },
  render() {
    const {
      mergedTheme,
      scrollX,
      mergedClsPrefix,
      explicitlyScrollable,
      xScrollable,
      loadingKeySet,
      onResize,
      setHeaderScrollLeft,
      empty,
      shouldDisplayVirtualList,
      showLineGap
    } = this

    const contentStyle: CSSProperties = {
      minWidth: formatLength(scrollX) || '100%',
      // 延伸线空白高度，供末行 showLine 单元格伪元素使用
      '--i-show-line-gap': `${showLineGap}px`
    }
    if (scrollX)
      contentStyle.width = '100%'
    const createEmptyNode = (): VNode => (
      <div
        class={[
          `${mergedClsPrefix}-data-table-empty`,
          this.loading && `${mergedClsPrefix}-data-table-empty--hide`
        ]}
        style={[
          this.bodyStyle,
          xScrollable
            ? 'position: sticky; left: 0; width: var(--i-scrollbar-current-width);'
            : undefined
        ]}
        ref="emptyElRef"
      >
        {resolveSlot(this.dataTableSlots.empty, () => {
          return [
            <Empty theme={this.mergedTheme.peers.Empty} />
          ]
        })}
      </div>
    )

    const tableNode = (
      <Scrollbar
        {...this.scrollbarProps}
        ref="scrollbarInstRef"
        scrollable={explicitlyScrollable || xScrollable}
        class={`${mergedClsPrefix}-data-table-base-table-body`}
        style={!empty ? this.bodyStyle : undefined}
        theme={mergedTheme.peers.Scrollbar}
        contentStyle={contentStyle}
        container={
          shouldDisplayVirtualList ? this.virtualListContainer : undefined
        }
        content={shouldDisplayVirtualList ? this.virtualListContent : undefined}
        horizontalRailStyle={{ zIndex: 3 }}
        verticalRailStyle={{ zIndex: 3 }}
        internalExposeWidthCssVar={xScrollable && empty}
        xScrollable={xScrollable}
        onScroll={
          shouldDisplayVirtualList ? undefined : this.handleTableBodyScroll
        }
        internalOnUpdateScrollLeft={setHeaderScrollLeft}
        onResize={onResize}
      >
        {{
          default: () => {
            if (
              this.empty
              && this.hasExternalHeader
              && (this.explicitlyScrollable || this.xScrollable)
            ) {
              // Placeholder for outer header to sync scroll state
              return createEmptyNode()
            }
            const {
              cols,
              bodyData,
              spanLayout,
              fixedColumnLeftMap,
              fixedColumnRightMap,
              currentPage,
              rowClassName,
              mergedExpandedRowKeySet,
              stickyExpandedRows,
              componentId,
              childTriggerColIndex,
              rowProps,
              handleMouseleaveTable,
              handleMouseoverTable,
              renderExpand,
              handleCheckboxUpdateChecked,
              handleRadioUpdateChecked,
              handleUpdateExpanded,
              getCellEventProps,
              getRowDragProps,
              getRowEventProps,
              hasCellEvents,
              hasRowEvents,
              renderIndexCell,
              heightForRow,
              minRowHeight,
              virtualScrollX,
              editModeRef,
              isEditingCell,
              startCellEdit,
              startRowEdit,
              cancelEdit,
              registerFocusEl,
              showLineKeysSetRef,
              editable,
              conditionalStyles
            } = this
            const { length: colCount } = cols
            const {
              displayedData,
              hasChildren,
              rowDragEnabled,
              visibleRowNumberMap
            } = bodyData

            const indentStyle = hasChildren
              ? { width: pxfy(this.indent) }
              : undefined

            const { length: rowCount } = displayedData

            const bodyWidth = stickyExpandedRows ? this.bodyWidth : null
            const bodyWidthPx
              = bodyWidth === null ? undefined : `${bodyWidth}px`

            const {
              getColumnLeft,
              leftFixedCount: leftFixedColsCount,
              resolveWindow,
              rightFixedCount: rightFixedColsCount
            } = this.virtualColumnLayout

            // 同一次正文渲染中，所有可见行使用相同的横向列窗口。
            // resolveWindow 自身已有跨渲染缓存，这里再避免每行一次函数调用，
            // 同时保持 start/end 变化时的安全回退。
            let renderWindowStart = -1
            let renderWindowEnd = -1
            let renderWindow: ReturnType<typeof resolveWindow> | undefined

            const renderRow = ({
              // Normal
              rowInfo,
              displayedRowIndex,
              isVirtual,
              // Virtual X
              isVirtualX,
              startColIndex,
              endColIndex
            }: {
              rowInfo: RowRenderInfo
              displayedRowIndex: number
              isVirtual: boolean
              // for horizontal virtual list
              isVirtualX: boolean
              startColIndex: number
              endColIndex: number
            }): VNode => {
              const { index: actualRowIndex } = rowInfo
              if ('isExpandedRow' in rowInfo) {
                const {
                  tmNode: { key, rawNode }
                } = rowInfo
                return (
                  <tr
                    class={`${mergedClsPrefix}-data-table-tr ${mergedClsPrefix}-data-table-tr--expanded`}
                    key={`${key}__expand`}
                    data-n-row-index={displayedRowIndex}
                  >
                    <td
                      class={[
                        `${mergedClsPrefix}-data-table-td`,
                        `${mergedClsPrefix}-data-table-td--last-col`,
                        displayedRowIndex + 1 === rowCount
                        && `${mergedClsPrefix}-data-table-td--last-row`
                      ]}
                      colspan={colCount}
                    >
                      {stickyExpandedRows ? (
                        <div
                          class={`${mergedClsPrefix}-data-table-expand`}
                          style={{
                            width: bodyWidthPx
                          }}
                        >
                          {renderExpand!(rawNode, actualRowIndex)}
                        </div>
                      ) : (
                        renderExpand!(rawNode, actualRowIndex)
                      )}
                    </td>
                  </tr>
                )
              }
              const isSummary = 'isSummaryRow' in rowInfo
              const striped = !isSummary && rowInfo.striped
              const { tmNode, key: rowKey } = rowInfo
              const { rawNode: rowData } = tmNode
              const expanded = mergedExpandedRowKeySet.has(rowKey)
              const props
                = !isSummary && rowProps
                  ? rowProps(rowData, actualRowIndex)
                  : undefined
              const mergedRowClassName = isSummary
                ? ''
                : typeof rowClassName === 'string'
                  ? rowClassName
                  : createRowClassName(rowData, actualRowIndex, rowClassName)
              // 行级条件样式
              const conditionalRowStyle = !isSummary
                ? resolveConditionalStyle(
                    conditionalStyles.row,
                    {
                      scope: 'row',
                      rowData,
                      rowIndex: actualRowIndex,
                      level: (tmNode as TmNode).level,
                      isLeaf: (tmNode as TmNode).isLeaf
                    }
                  )
                : {}
              const centerColumnStart = leftFixedColsCount
              const centerColumnEnd = colCount - rightFixedColsCount
              let renderedCenterStart = centerColumnStart
              let renderedCenterEnd = centerColumnEnd
              let iteratedCols: readonly ColItem[] = cols
              if (isVirtualX) {
                if (
                  renderWindow === undefined
                  || renderWindowStart !== startColIndex
                  || renderWindowEnd !== endColIndex
                ) {
                  renderWindow = resolveWindow(startColIndex, endColIndex)
                  renderWindowStart = startColIndex
                  renderWindowEnd = endColIndex
                }
                const columnWindow = renderWindow
                const windowColumns = columnWindow.columns
                const windowCenterStart = Math.max(
                  centerColumnStart,
                  columnWindow.startIndex
                )
                const windowCenterEnd = Math.min(
                  centerColumnEnd,
                  columnWindow.endIndex + 1
                )
                renderedCenterStart = Math.min(
                  windowCenterStart,
                  windowCenterEnd
                )
                renderedCenterEnd = Math.max(
                  renderedCenterStart,
                  windowCenterEnd
                )
                const additionalOwnerIndexes
                  = spanLayout.getAdditionalOwnerColumnIndexes(
                    displayedRowIndex,
                    startColIndex,
                    endColIndex
                  )
                if (additionalOwnerIndexes.length) {
                  const columnByIndex = new Map(
                    windowColumns.map(column => [column.index, column])
                  )
                  additionalOwnerIndexes.forEach((columnIndex) => {
                    columnByIndex.set(columnIndex, cols[columnIndex])
                    renderedCenterStart = Math.min(
                      renderedCenterStart,
                      columnIndex
                    )
                  })
                  iteratedCols = [...columnByIndex.values()].sort(
                    (left, right) => left.index - right.index
                  )
                }
                else {
                  iteratedCols = windowColumns
                }
                iteratedCols.forEach((column) => {
                  if (column.fixed)
                    return
                  const state = spanLayout.getCell(
                    displayedRowIndex,
                    column.index
                  )
                  renderedCenterEnd = Math.max(
                    renderedCenterEnd,
                    state?.range.colEnd ?? column.index + 1
                  )
                })
              }
              const virtualXRowHeight = isVirtualX
                ? pxfy(heightForRow?.(rowData, actualRowIndex) || minRowHeight)
                : undefined
              const virtualStartRowIndex = isVirtual
                ? getViewportStartIndex(this.virtualListRef)
                : 0
              const cells = iteratedCols.map((col) => {
                const colIndex = col.index
                const spanState = spanLayout.getCell(
                  displayedRowIndex,
                  colIndex
                )
                const spanRange = spanState?.range
                const isViewportOwner
                  = spanState?.kind === 'row-continuation'
                    && isVirtual
                    && displayedRowIndex === virtualStartRowIndex
                if (
                  spanState?.kind === 'covered'
                  || (spanState?.kind === 'row-continuation' && !isViewportOwner)
                ) {
                  return null
                }
                const { column } = col
                const colKey = col.key
                const mergedColSpan = spanRange?.colSpan ?? 1
                const mergedRowSpan = spanRange?.rowSpan ?? 1
                const renderedRowSpan
                  = isViewportOwner && spanRange !== undefined
                    ? spanRange.rowEnd - displayedRowIndex
                    : mergedRowSpan
                const isLastCol = spanRange
                  ? spanRange.colEnd === colCount
                  : colIndex + 1 === colCount
                const isLastRow = spanRange
                  ? spanRange.rowEnd === rowCount
                  : displayedRowIndex + 1 === rowCount
                const isCrossRowTd = mergedRowSpan > 1
                let isSpanHovered = false
                if (
                  isCrossRowTd
                  && this.hoverKey !== null
                  && spanRange !== undefined
                ) {
                  for (
                    let rowIndex = spanRange.ownerRowIndex;
                    rowIndex < spanRange.rowEnd;
                    rowIndex++
                  ) {
                    if (displayedData[rowIndex]?.key === this.hoverKey) {
                      isSpanHovered = true
                      break
                    }
                  }
                }
                const spanOwnerRow
                  = spanRange === undefined
                    ? undefined
                    : displayedData[spanRange.ownerRowIndex]
                const spanBackgroundColor
                  = isVirtual && spanRange !== undefined && !isSpanHovered
                    ? spanOwnerRow && 'isSummaryRow' in spanOwnerRow
                      ? 'var(--i-merged-th-color)'
                      : spanOwnerRow
                        && 'striped' in spanOwnerRow
                        && spanOwnerRow.striped
                        ? 'var(--i-merged-td-color-striped)'
                        : 'var(--i-merged-td-color)'
                    : undefined
                const cellRowInfo
                  = isViewportOwner && spanRange !== undefined
                    ? displayedData[spanRange.ownerRowIndex]
                    : rowInfo
                if (!cellRowInfo || 'isExpandedRow' in cellRowInfo)
                  return null
                const cellIsSummary = 'isSummaryRow' in cellRowInfo
                const cellRowData = cellRowInfo.tmNode.rawNode
                const cellActualRowIndex = cellRowInfo.index
                const cellRowKey = cellRowInfo.key
                const cellTmNode = cellRowInfo.tmNode
                const cellExpanded = mergedExpandedRowKeySet.has(cellRowKey)
                const { cellProps } = column
                const summaryCell = cellIsSummary
                  ? getSummaryCell(cellRowData as SummaryRowData, column)
                  : undefined
                const resolvedCellProps = cellProps?.(
                  cellRowData,
                  cellActualRowIndex
                )
                // 单元格条件样式
                const conditionalCellStyle = !cellIsSummary
                  ? resolveConditionalStyle(
                      conditionalStyles.cell,
                      {
                        scope: 'cell',
                        rowData: cellRowData,
                        rowIndex: cellActualRowIndex,
                        column,
                        columnKey: colKey,
                        // 响应式 getter：数据变化时实时取最新值
                        get value() {
                          return getColumnValue(cellRowData, colKey)
                        },
                        level: (cellTmNode as TmNode).level,
                        isLeaf: (cellTmNode as TmNode).isLeaf
                      }
                    )
                  : {}
                const cellEventProps
                  = cellIsSummary || !hasCellEvents
                    ? undefined
                    : getCellEventProps({
                        column,
                        columnIndex: colIndex,
                        columnKey: colKey,
                        rowData: cellRowData,
                        rowIndex: cellActualRowIndex,
                        rowKey: cellRowKey,
                        treePath: createTreeRowPath(cellTmNode as TmNode)
                      })
                // 编辑态：点击普通可编辑列进入编辑，点击功能列取消编辑
                const isEditableColumn
                  = column.type === undefined
                    && column.editable !== false
                const editCellProps = editable
                  ? {
                      onClick: () => {
                        if (isEditableColumn) {
                          // 编辑器内部控件点击会冒泡到 td；已处于当前编辑态时
                          // 不要重复创建状态，避免重建第三方编辑组件。
                          if (!isEditingCell(cellRowKey, colKey)) {
                            if (editModeRef === 'row')
                              startRowEdit(cellRowKey, colKey)
                            else
                              startCellEdit(cellRowKey, colKey)
                          }
                        }
                        else {
                          cancelEdit()
                        }
                      }
                    }
                  : undefined
                // 三者（或条件样式）为空时复用空对象，避免每次渲染都调用 mergeProps
                // 优先级：cellProps(列配置) > cell 条件样式 > 事件/编辑态
                const mergedCellProps
                  = resolvedCellProps
                    || cellEventProps
                    || editCellProps
                    || conditionalCellStyle.className
                    || conditionalCellStyle.style
                    ? (mergeProps(
                        conditionalCellStyle as Parameters<typeof mergeProps>[number],
                        resolvedCellProps as Parameters<typeof mergeProps>[number],
                        cellEventProps as Parameters<typeof mergeProps>[number],
                        editCellProps as Parameters<typeof mergeProps>[number]
                      ) as HTMLAttributes)
                    : EMPTY_CELL_PROPS
                const isTreeCell
                  = column.type === undefined
                    && hasChildren
                    && colIndex === childTriggerColIndex
                const treeLevel
                  = isTreeCell && !cellIsSummary && 'level' in cellTmNode
                    ? cellTmNode.level
                    : 0
                const indentOffsetStyle = isTreeCell
                  ? ({ '--indent-offset': treeLevel } as CSSProperties)
                  : undefined
                const effectiveFixed = col.fixed
                return (
                  <td
                    {...mergedCellProps}
                    key={colKey}
                    style={[
                      {
                        backgroundColor: spanBackgroundColor,
                        textAlign: column.align || undefined,
                        width: pxfy(
                          isVirtualX && spanRange
                            ? getColumnLeft(spanRange.colEnd)
                            - getColumnLeft(spanRange.ownerColumnIndex)
                            : isVirtualX
                              ? col.width
                              : column.width
                        )
                      },
                      isVirtualX
                      && heightForRow !== undefined && {
                        height: virtualXRowHeight
                      },
                      isVirtualX && !effectiveFixed
                        ? {
                            left: pxfy(getColumnLeft(colIndex)),
                            top: 0,
                            bottom: 0
                          }
                        : {
                            left: pxfy(fixedColumnLeftMap[colKey]?.start),
                            right: pxfy(fixedColumnRightMap[colKey]?.start)
                          },
                      indentOffsetStyle,
                      conditionalRowStyle.style,
                      summaryCell?.style,
                      mergedCellProps.style || ''
                    ]}
                    colspan={mergedColSpan}
                    rowspan={
                      isVirtual
                        ? spanRange === undefined
                          ? undefined
                          : renderedRowSpan
                        : mergedRowSpan
                    }
                    data-col-key={colKey}
                    class={[
                      `${mergedClsPrefix}-data-table-td`,
                      column.className,
                      mergedCellProps.class,
                      cellIsSummary
                      && `${mergedClsPrefix}-data-table-td--summary`,
                      summaryCell?.className,
                      isSpanHovered
                      && `${mergedClsPrefix}-data-table-td--hover`,
                      effectiveFixed
                      && `${mergedClsPrefix}-data-table-td--fixed-${effectiveFixed}`,
                      column.align
                      && `${mergedClsPrefix}-data-table-td--${column.align}-align`,
                      isTreeCell && `${mergedClsPrefix}-data-table-td--tree`,
                      column.type === 'selection'
                      && `${mergedClsPrefix}-data-table-td--selection`,
                      column.type === 'expand'
                      && `${mergedClsPrefix}-data-table-td--expand`,
                      column.type === 'index'
                      && `${mergedClsPrefix}-data-table-td--index`,
                      isLastCol && `${mergedClsPrefix}-data-table-td--last-col`,
                      isLastRow && `${mergedClsPrefix}-data-table-td--last-row`,
                      isLastRow
                      && isShowLineColumn(column, showLineKeysSetRef)
                      && (column.fixed === 'left'
                        ? `${mergedClsPrefix}-data-table-td--show-line`
                        : `${mergedClsPrefix}-data-table-td--show-line-left`)
                    ]}
                  >
                    {isTreeCell ? (
                      <div
                        class={[
                          `${mergedClsPrefix}-data-table-tree-cell`,
                          column.ellipsis
                          && `${mergedClsPrefix}-data-table-tree-cell--ellipsis`
                        ]}
                      >
                        {[
                          repeat(
                            treeLevel,
                            <div
                              class={`${mergedClsPrefix}-data-table-indent`}
                              style={indentStyle}
                            />
                          ),
                          cellIsSummary
                          || !('isLeaf' in cellTmNode)
                          || cellTmNode.isLeaf ? (
                                <div
                                  class={`${mergedClsPrefix}-data-table-expand-placeholder`}
                                />
                              ) : (
                                <ExpandTrigger
                                  class={`${mergedClsPrefix}-data-table-expand-trigger`}
                                  clsPrefix={mergedClsPrefix}
                                  expanded={cellExpanded}
                                  rowData={cellRowData}
                                  renderExpandIcon={this.renderExpandIcon}
                                  loading={loadingKeySet.has(cellRowKey)}
                                  onClick={() => {
                                    handleUpdateExpanded(cellRowKey, cellTmNode)
                                  }}
                                />
                              )
                        ]}
                        <div
                          class={`${mergedClsPrefix}-data-table-tree-cell__content`}
                        >
                          {renderDataTableCell({
                            clsPrefix: mergedClsPrefix,
                            index: cellActualRowIndex,
                            columnIndex: colIndex,
                            rowKey: cellRowKey,
                            row: cellRowData,
                            column: column as TableBaseColumn,
                            isSummary: cellIsSummary,
                            renderCell: this.renderCell,
                            slots: this.dataTableSlots,
                            isCellEditing: isEditingCell,
                            registerFocusEl
                          })}
                        </div>
                      </div>
                    ) : column.type === 'selection' ? (
                      !cellIsSummary ? (
                        column.multiple === false ? (
                          <RenderSafeRadio
                            key={currentPage}
                            rowKey={cellRowKey}
                            disabled={cellTmNode.disabled}
                            onUpdateChecked={() => {
                              handleRadioUpdateChecked(cellTmNode as TmNode)
                            }}
                          />
                        ) : (
                          <RenderSafeCheckbox
                            key={currentPage}
                            rowKey={cellRowKey}
                            disabled={cellTmNode.disabled}
                            onUpdateChecked={(checked: boolean, e) => {
                              handleCheckboxUpdateChecked(
                                cellTmNode as TmNode,
                                checked,
                                e.shiftKey
                              )
                            }}
                          />
                        )
                      ) : null
                    ) : column.type === 'index' ? (
                      !cellIsSummary ? (
                        renderIndexCell({
                          column,
                          draggable: rowDragEnabled,
                          index:
                            visibleRowNumberMap.get(cellRowKey)
                            ?? cellActualRowIndex + 1,
                          rowIndex: cellActualRowIndex,
                          rowData: cellRowData,
                          rowKey: cellRowKey,
                          treeNode: cellTmNode as TmNode
                        })
                      ) : null
                    ) : column.type === 'expand' ? (
                      !cellIsSummary ? (
                        !column.expandable
                        || column.expandable?.(cellRowData) ? (
                              <ExpandTrigger
                                clsPrefix={mergedClsPrefix}
                                rowData={cellRowData}
                                expanded={cellExpanded}
                                renderExpandIcon={this.renderExpandIcon}
                                onClick={() => {
                                  handleUpdateExpanded(cellRowKey, null)
                                }}
                              />
                            ) : null
                      ) : null
                    ) : (
                      renderDataTableCell({
                        clsPrefix: mergedClsPrefix,
                        index: cellActualRowIndex,
                        columnIndex: colIndex,
                        rowKey: cellRowKey,
                        row: cellRowData,
                        column,
                        isSummary: cellIsSummary,
                        renderCell: this.renderCell,
                        slots: this.dataTableSlots,
                        isCellEditing: isEditingCell,
                        registerFocusEl
                      })
                    )}
                  </td>
                )
              })

              if (isVirtualX) {
                const leftSpacer = renderVirtualColumnSpacer(
                  mergedClsPrefix,
                  `${String(rowKey)}__virtual_left`,
                  renderedCenterStart - centerColumnStart
                )
                if (leftSpacer)
                  cells.splice(leftFixedColsCount, 0, leftSpacer)
                const rightSpacer = renderVirtualColumnSpacer(
                  mergedClsPrefix,
                  `${String(rowKey)}__virtual_right`,
                  centerColumnEnd - renderedCenterEnd
                )
                if (rightSpacer) {
                  cells.splice(
                    cells.length - rightFixedColsCount,
                    0,
                    rightSpacer
                  )
                }
              }

              const rowEventProps
                = isSummary || !hasRowEvents
                  ? undefined
                  : getRowEventProps({
                      rowData,
                      rowIndex: actualRowIndex,
                      rowKey
                    })
              const dragProps
                = isSummary || !rowDragEnabled
                  ? undefined
                  : getRowDragProps(rowData, rowKey, tmNode as TmNode)
              const rowPropList = [props, rowEventProps, dragProps].filter(
                Boolean
              ) as Array<Parameters<typeof mergeProps>[number]>
              const mergedRowProps
                = rowPropList.length > 1
                  ? (mergeProps(...rowPropList) as HTMLAttributes)
                  : ((rowPropList[0] || {}) as HTMLAttributes)
              const row = (
                <tr
                  {...mergedRowProps}
                  key={rowKey}
                  data-n-row-index={displayedRowIndex}
                  class={[
                    `${mergedClsPrefix}-data-table-tr`,
                    isSummary && `${mergedClsPrefix}-data-table-tr--summary`,
                    striped && `${mergedClsPrefix}-data-table-tr--striped`,
                    expanded && `${mergedClsPrefix}-data-table-tr--expanded`,
                    mergedRowClassName,
                    conditionalRowStyle.className,
                    mergedRowProps.class
                  ]}
                  style={[
                    mergedRowProps.style,
                    conditionalRowStyle.style,
                    isVirtualX && { height: virtualXRowHeight }
                  ]}
                >
                  {cells}
                </tr>
              )
              return row
            }

            if (!this.shouldDisplayVirtualList) {
              return (
                <>
                  <table
                    class={`${mergedClsPrefix}-data-table-table`}
                    onMouseleave={handleMouseleaveTable}
                    onMouseover={handleMouseoverTable}
                    style={{
                      minWidth: '100%',
                      tableLayout: this.mergedTableLayout,
                      width: formatLength(scrollX)
                    }}
                  >
                    <colgroup>
                      {cols.map(col => (
                        <col key={col.key} style={col.style}></col>
                      ))}
                    </colgroup>
                    {this.renderHeader ? (
                      <TableHeader discrete={false} />
                    ) : null}
                    {!this.empty ? (
                      <tbody
                        data-n-id={componentId}
                        class={`${mergedClsPrefix}-data-table-tbody`}
                      >
                        {displayedData.map((rowInfo, displayedRowIndex) => {
                          return renderRow({
                            rowInfo,
                            displayedRowIndex,
                            isVirtual: false,
                            isVirtualX: false,
                            startColIndex: -1,
                            endColIndex: -1
                          })
                        })}
                      </tbody>
                    ) : null}
                  </table>
                  {this.empty && this.xScrollable ? createEmptyNode() : null}
                </>
              )
            }
            else {
              return (
                <VirtualList
                  ref="virtualListRef"
                  items={displayedData}
                  itemSize={this.minRowHeight}
                  visibleItemsTag={VirtualListItemWrapper}
                  visibleItemsProps={{
                    clsPrefix: mergedClsPrefix,
                    id: componentId,
                    cols,
                    width: formatLength(scrollX),
                    onMouseleave: handleMouseleaveTable,
                    onMouseover: handleMouseoverTable
                  }}
                  showScrollbar={false}
                  onResize={this.handleVirtualListResize}
                  onScroll={this.handleVirtualListScroll}
                  itemsStyle={contentStyle}
                  // Virtual rows must be measured whenever no explicit row-height
                  // function is provided.  Disabling measurement for horizontal
                  // virtualization makes the list assume `minRowHeight` while
                  // table cells use their natural height, so the translated
                  // virtual window drifts from the real rows after fast scrolling
                  // (most visible at fixed-column boundaries).
                  itemResizable={heightForRow === undefined}
                  columns={cols}
                  renderItemWithCols={
                    virtualScrollX
                      ? ({ itemIndex, item, startColIndex, endColIndex }) => {
                          return renderRow({
                            displayedRowIndex: itemIndex,
                            isVirtual: true,
                            isVirtualX: true,
                            rowInfo: item as RowRenderInfo,
                            startColIndex,
                            endColIndex
                          })
                        }
                      : undefined
                  }
                >
                  {{
                    default: ({
                      item,
                      index,
                      renderedItemWithCols
                    }: {
                      item: RowRenderInfo
                      index: number
                      renderedItemWithCols: VNodeChild
                    }) => {
                      if (renderedItemWithCols)
                        return renderedItemWithCols
                      return renderRow({
                        rowInfo: item,
                        displayedRowIndex: index,
                        isVirtual: true,
                        isVirtualX: false,
                        startColIndex: 0,
                        endColIndex: 0
                      })
                    }
                  }}
                </VirtualList>
              )
            }
          }
        }}
      </Scrollbar>
    )

    if (this.empty) {
      if (this.explicitlyScrollable || this.xScrollable) {
        // empty node is integrated into table node
        return tableNode
      }
      else {
        return (
          <VResizeObserver onResize={this.onResize}>
            {{ default: createEmptyNode }}
          </VResizeObserver>
        )
      }
    }
    return tableNode
  }
})
