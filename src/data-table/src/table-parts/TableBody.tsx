import type { CSSProperties, PropType, VNode } from 'vue'
import type { ScrollbarInst } from '../../../_internal'
import type {
  MainTableBodyRef,
  RowData,
  RowKey
} from '../interface'
import type { VirtualListInst } from '../virtualization'
import {
  computed,
  defineComponent,
  Fragment,
  h,
  inject,
  ref,
  toRef
} from 'vue'
import { Scrollbar } from '../../../_internal'
import { formatLength } from '../../../_utils'
import { useBodyAutoScroll } from '../composables/use-body-auto-scroll'
import { useBodyData } from '../composables/use-body-data'
import { useBodyExpand } from '../composables/use-body-expand'
import { useBodyObservers } from '../composables/use-body-observers'
import { useBodyScrollApi } from '../composables/use-body-scroll-api'
import { useBodySelection } from '../composables/use-body-selection'
import { useBodyVirtualHandlers } from '../composables/use-body-virtual-handlers'
import { useRowDrag } from '../composables/use-row-drag'
import { useShowLineGap } from '../composables/use-show-line-gap'
import { useTableEvents } from '../composables/use-table-events'
import { useTableSpanLayout } from '../composables/use-table-span'
import {
  dataTableCheckKey,
  dataTableDataKey,
  dataTableEditKey,
  dataTableLayoutKey,
  dataTableScrollKey,
  dataTableThemeKey
} from '../interface'
import { groupConditionalStyles } from '../utils/index'
import { ResizeObserver as VResizeObserver } from '../virtualization'
import { renderBodyContent } from './body/body-content'
import { renderBodyEmpty } from './body/body-empty'

// 复用空 props，避免每个单元格无事件时也创建新对象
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
      componentId,
      mergedClsPrefixRef,
      mergedThemeRef,
      renderCell
    } = inject(dataTableThemeKey)!
    const {
      bodyWidthRef,
      scrollXRef,
      colsRef,
      virtualColumnLayoutRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      mergedTableLayoutRef,
      childTriggerColIndexRef,
      indentRef,
      rowPropsRef,
      rowClassNameRef,
      stripedRef,
      virtualScrollRef,
      virtualScrollXRef,
      heightForRowRef,
      minRowHeightRef,
      xScrollableRef,
      explicitlyScrollableRef,
      scrollbarPropsRef,
      showLineKeysSetRef
    } = inject(dataTableLayoutKey)!
    const {
      mergedExpandedRowKeysRef,
      paginatedDataRef,
      mergedCurrentPageRef,
      renderExpandRef,
      hoverKeyRef,
      summaryRowsRef,
      loadingRef,
      onLoadRef,
      loadingKeySetRef,
      expandableRef,
      stickyExpandedRowsRef,
      renderExpandIconRef,
      treeMateRef,
      doUpdateExpandedRowKeys,
      doUpdateData
    } = inject(dataTableDataKey)!
    const { doCheck, doUncheck } = inject(dataTableCheckKey)!
    const {
      editModeRef,
      isEditingCell,
      isRowEditing,
      startCellEdit,
      startRowEdit,
      cancelEdit,
      registerFocusEl
    } = inject(dataTableEditKey)!
    const { setHeaderScrollLeft, handleTableBodyScroll } = inject(dataTableScrollKey)!
    const editableRef = computed(() => dataTableProps.editable)
    const conditionalStylesRef = computed(() =>
      groupConditionalStyles(dataTableProps.conditionalStyles)
    )
    const scrollbarInstRef = ref<ScrollbarInst | null>(null)
    const virtualListRef = ref<VirtualListInst | null>(null)
    const emptyRef = computed(() => paginatedDataRef.value.length === 0)
    const shouldDisplayVirtualListRef = computed(
      () => virtualScrollRef.value && !emptyRef.value
    )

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
    const { getScrollContainer, scrollTo } = useBodyScrollApi({
      virtualListRef,
      scrollbarInstRef,
      virtualScrollRef,
      virtualListContainer: () => virtualListRef.value?.listElRef || null,
      getVirtualScrollContainer: () => shouldDisplayVirtualListRef.value
    })
    const { gapRef: showLineGapRef, update: updateShowLineGap } = useShowLineGap({
      showLineKeysRef: showLineKeysSetRef,
      scrollbarRef: scrollbarInstRef,
      getScrollContainer
    })
    useBodyObservers({
      colsRef,
      bodyDataRef,
      virtualListRef,
      scrollbarInstRef,
      shouldDisplayVirtualListRef,
      updateShowLineGap
    })

    useBodyAutoScroll({
      autoScrollRef: toRef(dataTableProps, 'autoScroll'),
      enabledRef: shouldDisplayVirtualListRef,
      getScrollContainer
    })

    const spanLayoutRef = useTableSpanLayout(bodyDataRef, colsRef)
    function getRowInfo(key: RowKey): RowData | undefined {
      return treeMateRef.value.getNode(key)?.rawNode
    }
    const { handleCheckboxUpdateChecked, handleRadioUpdateChecked } = useBodySelection({
      paginatedDataRef,
      getRowInfo,
      doCheck,
      doUncheck
    })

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
    const { handleUpdateExpanded } = useBodyExpand({
      expandedRowKeysRef: mergedExpandedRowKeysRef,
      loadingKeySetRef,
      onLoadRef,
      onUpdateExpandedRowKeys: doUpdateExpandedRowKeys
    })
    const {
      handleMouseleaveTable,
      handleMouseoverTable,
      virtualListContainer,
      virtualListContent,
      handleVirtualListScroll,
      handleVirtualListResize,
      syncRowHeight
    } = useBodyVirtualHandlers({
      virtualListRef,
      bodyDataRef,
      hoverKeyRef,
      scrollbarInstRef,
      heightForRowRef,
      handleTableBodyScroll,
      onResize: props.onResize
    })
    const exposedMethods: MainTableBodyRef = {
      getScrollContainer,
      syncRowHeight,
      scrollTo
    }
    return {
      bodyWidth: bodyWidthRef,
      dataTableSlots,
      componentId,
      scrollbarInstRef,
      virtualListRef,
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
    const createEmptyNode = (): VNode => renderBodyEmpty({
      clsPrefix: mergedClsPrefix,
      loading: this.loading,
      bodyStyle: this.bodyStyle,
      xScrollable,
      slots: this.dataTableSlots,
      theme: this.mergedTheme.peers.Empty,
    })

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
            return renderBodyContent({
              cols: this.cols,
              bodyData: this.bodyData,
              spanLayout: this.spanLayout,
              fixedColumnLeftMap: this.fixedColumnLeftMap,
              fixedColumnRightMap: this.fixedColumnRightMap,
              currentPage: this.currentPage,
              rowClassName: this.rowClassName,
              mergedExpandedRowKeySet: this.mergedExpandedRowKeySet,
              stickyExpandedRows: this.stickyExpandedRows,
              componentId: this.componentId,
              childTriggerColIndex: this.childTriggerColIndex,
              rowProps: this.rowProps,
              handleMouseleaveTable: this.handleMouseleaveTable,
              handleMouseoverTable: this.handleMouseoverTable,
              renderExpand: this.renderExpand,
              handleCheckboxUpdateChecked: this.handleCheckboxUpdateChecked,
              handleRadioUpdateChecked: this.handleRadioUpdateChecked,
              handleUpdateExpanded: this.handleUpdateExpanded,
              getCellEventProps: this.getCellEventProps,
              getRowDragProps: this.getRowDragProps,
              getRowEventProps: this.getRowEventProps,
              hasCellEvents: this.hasCellEvents,
              hasRowEvents: this.hasRowEvents,
              renderIndexCell: this.renderIndexCell,
              heightForRow: this.heightForRow,
              minRowHeight: this.minRowHeight,
              virtualScrollX: this.virtualScrollX,
              editModeRef: this.editModeRef,
              isEditingCell: this.isEditingCell,
              startCellEdit: this.startCellEdit,
              startRowEdit: this.startRowEdit,
              cancelEdit: this.cancelEdit,
              registerFocusEl: this.registerFocusEl,
              showLineKeysSetRef: this.showLineKeysSetRef,
              editable: this.editable,
              conditionalStyles: this.conditionalStyles,
              indent: this.indent,
              bodyWidth: this.bodyWidth,
              virtualColumnLayout: this.virtualColumnLayout,
              mergedClsPrefix,
              loadingKeySet: this.loadingKeySet,
              renderExpandIcon: this.renderExpandIcon,
              renderCell: this.renderCell,
              dataTableSlots: this.dataTableSlots,
              mergedTableLayout: this.mergedTableLayout,
              scrollX,
              renderHeader: this.renderHeader,
              empty,
              xScrollable,
              virtualListRef: this.virtualListRef,
              hoverKey: this.hoverKey,
              shouldDisplayVirtualList,
              handleVirtualListResize: this.handleVirtualListResize,
              handleVirtualListScroll: this.handleVirtualListScroll,
              contentStyle,
              createEmptyNode
            })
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
