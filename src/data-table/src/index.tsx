import type { CSSProperties, SlotsType } from 'vue'
import type { MergedScrollOptions } from '../../_internal/scrollbar/src/interface'
import type {
  DataTableInst,
  DataTableSlots,
  MainTableRef,
  RowKey
} from './interface'
import type { VirtualListScrollToOptions } from './virtualization'
import { off, on } from 'evtd'
import { createId } from 'seemly'
import {
  computed,
  defineComponent,
  h,
  onMounted,
  onUnmounted,
  provide,
  ref,
  toRef,
  Transition
} from 'vue'
import { BaseLoading } from '../../_internal'
import { useTheme } from '../../_mixins'
import { call, resolveSlot } from '../../_utils'
import { namespace } from '../../_utils/cssr'
import { dataTableDark, dataTableLight } from '../styles'
import { useAutoVirtualScroll } from './composables/use-auto-virtual-scroll'
import { useCheck } from './composables/use-check'
import { useCrossHover } from './composables/use-cross-hover'
import { useExpand } from './composables/use-expand'
import { useGroupHeader } from './composables/use-group-header'
import { useResizable } from './composables/use-resizable'
import { useScroll } from './composables/use-scroll'
import { useScrollX } from './composables/use-scroll-x'
import { useTableData } from './composables/use-table-data'
import { useTableEdit } from './composables/use-table-edit'
import { useTableSummary } from './composables/use-table-summary'
import { dataTableCheckKey, dataTableDataKey, dataTableEditKey, dataTableLayoutKey, dataTableProps, dataTableScrollKey, dataTableThemeKey } from './interface'
import style from './styles/index.cssr'
import MainTable from './table-parts'
import { useVirtualColumnLayout } from './virtualization/vue/use-virtual-column-layout'

export default defineComponent({
  name: 'DataTable',
  alias: ['AdvancedTable'],
  props: dataTableProps,
  slots: Object as SlotsType<DataTableSlots>,
  setup(props, { slots }) {
    const mergedBorderedRef = computed(() => props.bordered ?? true)
    const mergedClsPrefixRef = computed(() => namespace)
    const themeRef = useTheme(
      '-data-table',
      style,
      computed(() => (props.dark ? dataTableDark : dataTableLight)),
      props
    )
    const bodyWidthRef = ref<number | null>(null)
    const mainTableInstRef = ref<MainTableRef | null>(null)
    const { getResizableWidth, clearResizableWidth, doUpdateResizableWidth }
      = useResizable(() => new Set(props.showLine))
    const {
      rowsRef,
      colsRef,
      hasEllipsisRef,
      leftFixedColumnsRef: effectiveLeftFixedColumnsRef,
      rightFixedColumnsRef: effectiveRightFixedColumnsRef
    } = useGroupHeader(props, getResizableWidth)
    const virtualColumnLayoutRef = useVirtualColumnLayout(colsRef)
    const { mergedScrollXRef } = useScrollX(colsRef)

    const {
      treeMateRef,
      mergedCurrentPageRef,
      paginatedDataRef,
      rawPaginatedDataRef,
      selectionColumnRef,
      hoverKeyRef,
      childTriggerColIndexRef,
      onUnstableColumnResize
    } = useTableData(props)

    const mergedEmptyRef = computed(() => paginatedDataRef.value.length === 0)
    const summaryRef = toRef(props, 'summary')
    const summaryRowsRef = useTableSummary({
      tableDataRef: toRef(props, 'data'),
      paginatedDataRef,
      summaryRef
    })

    /**
     * 触发表格数据更新事件，由外部受控更新数据顺序。
     *
     * @param data - 更新后的表格数据
     */
    function doUpdateData(data: typeof props.data): void {
      if (props['onUpdate:data'])
        call(props['onUpdate:data'], data)
      if (props.onUpdateData)
        call(props.onUpdateData, data)
    }

    const {
      doCheckAll,
      doUncheckAll,
      doCheck,
      doUncheck,
      headerCheckboxDisabledRef,
      someRowsCheckedRef,
      allRowsCheckedRef,
      mergedCheckedRowKeySetRef,
      mergedInderminateRowKeySetRef
    } = useCheck(props, {
      selectionColumnRef,
      treeMateRef,
      paginatedDataRef
    })
    const {
      stickyExpandedRowsRef,
      mergedExpandedRowKeysRef,
      renderExpandRef,
      expandableRef,
      doUpdateExpandedRowKeys
    } = useExpand(props, treeMateRef)
    const {
      editingRef,
      editModeRef,
      isEditingCell,
      isRowEditing,
      startCellEdit,
      startRowEdit,
      cancelEdit,
      registerFocusEl
    } = useTableEdit(props)

    // 点击表格外部取消编辑（用 evtd clickoutside，避免 document click 时序问题）
    const selfElRef = ref<HTMLElement | null>(null)
    useCrossHover({
      containerRef: selfElRef,
      enabled: toRef(props, 'crossHover'),
      clsPrefix: namespace
    })
    function handleClickOutside(): void {
      cancelEdit()
    }
    // 点击数据区空白（minHeight 撑出的 scrollbar 容器区域）时取消编辑
    function handleBlankClick(e: MouseEvent): void {
      if (!props.editable)
        return
      const target = e.target as HTMLElement | null
      if (!target)
        return
      // 空白区域的 target 是 scrollbar 容器或内容本身，而非其中的数据单元格
      if (
        target.classList.contains(`${namespace}-scrollbar-container`)
        || target.classList.contains(`${namespace}-scrollbar-content`)
      ) {
        cancelEdit()
      }
    }
    onMounted(() => {
      if (selfElRef.value) {
        on('clickoutside', selfElRef.value, handleClickOutside)
      }
    })
    onUnmounted(() => {
      if (selfElRef.value) {
        off('clickoutside', selfElRef.value, handleClickOutside)
      }
    })
    const { virtualScrollRef, virtualScrollXRef } = useAutoVirtualScroll(
      props,
      treeMateRef,
      colsRef
    )
    const maxHeightRef = toRef(props, 'maxHeight')
    const mergedTableLayoutRef = computed(() => {
      // Layout
      // virtual |descrete header | ellpisis => fixed
      //    = virtual | maxHeight | ellpisis => fixed
      if (
        virtualScrollRef.value
        || props.flexHeight
        || props.maxHeight !== undefined
        || hasEllipsisRef.value
        // 编辑模式切换单元格 UI（div/input）需要稳定列宽，避免列宽重算抖动
        || props.editable
      ) {
        return 'fixed'
      }
      return props.tableLayout
    })
    const {
      handleTableBodyScroll,
      handleTableHeaderScroll,
      syncScrollState,
      setHeaderScrollLeft,
      leftActiveFixedColKeyRef,
      leftActiveFixedChildrenColKeysRef,
      rightActiveFixedColKeyRef,
      rightActiveFixedChildrenColKeysRef,
      leftFixedColumnsRef,
      rightFixedColumnsRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      xScrollableRef,
      explicitlyScrollableRef,
      bodyVerticalScrollAtBottomRef,
      hasVerticalOverflowRef,
      hasBottomGapRef
    } = useScroll(props, {
      bodyWidthRef,
      mainTableInstRef,
      mergedCurrentPageRef,
      maxHeightRef,
      mergedTableLayoutRef,
      scrollXRef: mergedScrollXRef,
      getResizableWidth,
      leftFixedColumnsRef: effectiveLeftFixedColumnsRef,
      rightFixedColumnsRef: effectiveRightFixedColumnsRef
    })
    // showLine 列标识集合，供 resize 拦截与延伸线渲染复用
    const showLineKeysSetRef = computed(() => new Set(props.showLine))
    const mergedBottomBorderedRef = computed(() => {
      const { bottomBordered, flexHeight, maxHeight, minHeight }
        = props
      if (bottomBordered !== undefined)
        return bottomBordered
      // 存在边界高度或固定汇总时，last-row 底部阴影始终动态判断是否到达底部：
      // - 有滚动：未滚到底显示，滚到底隐藏（避免与外框/summary 重叠）
      // - 无滚动：内容未贴底（flexHeight/minHeight 撑出空白）显示，
      //   贴底（maxHeight 下内容恰好填满容器）隐藏避免与外框重叠
      if (mergedBorderedRef.value) {
        const hasBoundedHeight
          = flexHeight
            || maxHeight !== undefined
            || minHeight !== undefined
        if (!hasBoundedHeight)
          return false
        if (hasVerticalOverflowRef.value)
          return !bodyVerticalScrollAtBottomRef.value
        return hasBottomGapRef.value
      }
      // 无外框时最后一行同样不需要底部阴影
      return false
    })
    provide(dataTableThemeKey, {
      props,
      slots,
      componentId: createId(),
      mergedClsPrefixRef,
      mergedThemeRef: themeRef,
      renderCell: toRef(props, 'renderCell')
    })
    provide(dataTableLayoutKey, {
      xScrollableRef,
      explicitlyScrollableRef,
      indentRef: toRef(props, 'indent'),
      childTriggerColIndexRef,
      bodyWidthRef,
      scrollXRef: mergedScrollXRef,
      rowsRef,
      colsRef,
      virtualColumnLayoutRef,
      leftActiveFixedColKeyRef,
      leftActiveFixedChildrenColKeysRef,
      rightActiveFixedColKeyRef,
      rightActiveFixedChildrenColKeysRef,
      leftFixedColumnsRef,
      rightFixedColumnsRef,
      fixedColumnLeftMapRef,
      fixedColumnRightMapRef,
      showLineKeysSetRef,
      virtualScrollRef,
      virtualScrollXRef,
      heightForRowRef: toRef(props, 'heightForRow'),
      minRowHeightRef: toRef(props, 'minRowHeight'),
      virtualScrollHeaderRef: toRef(props, 'virtualScrollHeader'),
      headerHeightRef: toRef(props, 'headerHeight'),
      rowPropsRef: toRef(props, 'rowProps'),
      stripedRef: toRef(props, 'striped'),
      showHeaderRef: toRef(props, 'showHeader'),
      mergedTableLayoutRef,
      maxHeightRef,
      minHeightRef: toRef(props, 'minHeight'),
      flexHeightRef: toRef(props, 'flexHeight'),
      scrollbarPropsRef: toRef(props, 'scrollbarProps'),
      rowClassNameRef: toRef(props, 'rowClassName')
    })
    provide(dataTableDataKey, {
      treeMateRef,
      renderExpandIconRef: toRef(props, 'renderExpandIcon'),
      loadingKeySetRef: ref(new Set<RowKey>()),
      hoverKeyRef,
      paginatedDataRef,
      mergedCurrentPageRef,
      loadingRef: toRef(props, 'loading'),
      mergedExpandedRowKeysRef,
      expandableRef,
      stickyExpandedRowsRef,
      renderExpandRef,
      summaryRowsRef,
      rawPaginatedDataRef,
      onLoadRef: toRef(props, 'onLoad'),
      doUpdateData,
      doUpdateExpandedRowKeys
    })
    provide(dataTableCheckKey, {
      someRowsCheckedRef,
      allRowsCheckedRef,
      mergedCheckedRowKeySetRef,
      mergedInderminateRowKeySetRef,
      headerCheckboxDisabledRef,
      doCheck,
      doUncheck,
      doCheckAll,
      doUncheckAll
    })
    provide(dataTableEditKey, {
      editingRef,
      editModeRef,
      isEditingCell,
      isRowEditing,
      startCellEdit,
      startRowEdit,
      cancelEdit,
      registerFocusEl
    })
    provide(dataTableScrollKey, {
      syncScrollState,
      getResizableWidth,
      onUnstableColumnResize,
      clearResizableWidth,
      doUpdateResizableWidth,
      handleTableHeaderScroll,
      handleTableBodyScroll,
      setHeaderScrollLeft
    })
    const exposedMethods: DataTableInst = {
      // 公开签名保持重载（DataTableScrollTo），实现收敛为联合参数转发，
      // 仅在实例边界处做一次性类型对齐
      scrollTo: ((options: MergedScrollOptions | VirtualListScrollToOptions | number, y?: number) => {
        mainTableInstRef.value?.scrollTo(options, y)
      }) as unknown as DataTableInst['scrollTo'],
      syncRowHeight: (rowKey) => {
        mainTableInstRef.value?.syncRowHeight(rowKey)
      },
      getCurrentPageData: () => {
        return rawPaginatedDataRef.value
      }
    }
    const cssVarsRef = computed(() => {
      const theme = themeRef.value
      const {

        self: {
          borderColor,
          tdColorHover,
          thColor,
          thColorHover,
          tdColor,
          tdTextColor,
          thTextColor,
          thFontWeight,
          borderRadius,
          lineHeight,
          emptyPadding,
          resizableContainerSize,
          resizableSize,
          loadingColor,
          loadingSize,
          opacityLoading,
          tdColorStriped,
          tdColorHoverColumn,
          tdColorHoverCross,
          fontSize,
          thPadding,
          tdPadding
        }
      } = theme
      return {
        '--i-font-size': fontSize,
        '--i-th-padding': thPadding,
        '--i-td-padding': tdPadding,
        '--i-bezier': 'cubic-bezier(.4, 0, .2, 1)',
        '--i-border-radius': borderRadius,
        '--i-line-height': lineHeight,
        '--i-border-color': borderColor,
        '--i-th-color': thColor,
        '--i-th-color-hover': thColorHover,
        '--i-td-color': tdColor,
        '--i-td-color-hover': tdColorHover,
        '--i-td-color-hover-column': tdColorHoverColumn,
        '--i-td-color-hover-cross': tdColorHoverCross,
        '--i-th-text-color': thTextColor,
        '--i-td-text-color': tdTextColor,
        '--i-th-font-weight': thFontWeight,
        '--i-empty-padding': emptyPadding,
        '--i-resizable-container-size': resizableContainerSize,
        '--i-resizable-size': resizableSize,
        '--i-loading-size': loadingSize,
        '--i-loading-color': loadingColor,
        '--i-opacity-loading': opacityLoading,
        '--i-td-color-striped': tdColorStriped
      }
    })
    return {
      selfElRef,
      mainTableInstRef,
      mergedClsPrefix: mergedClsPrefixRef,
      mergedTheme: themeRef,
      paginatedData: paginatedDataRef,
      mergedBordered: mergedBorderedRef,
      mergedBottomBordered: mergedBottomBorderedRef,
      cssVars: cssVarsRef,
      mergedEmpty: mergedEmptyRef,
      handleBlankClick,
      ...exposedMethods
    }
  },
  render() {
    const { mergedClsPrefix, $slots, spinProps } = this
    const result = (
      <div
        ref="selfElRef"
        onClick={this.handleBlankClick}
        class={[
          `${mergedClsPrefix}-data-table`,
          {
            [`${mergedClsPrefix}-data-table--bordered`]: this.mergedBordered,
            [`${mergedClsPrefix}-data-table--bottom-bordered`]:
              this.mergedBottomBordered,
            [`${mergedClsPrefix}-data-table--single-line`]: this.singleLine,
            [`${mergedClsPrefix}-data-table--single-column`]: this.singleColumn,
            [`${mergedClsPrefix}-data-table--loading`]: this.loading,
            [`${mergedClsPrefix}-data-table--flex-height`]: this.flexHeight,
            [`${mergedClsPrefix}-data-table--empty`]: this.mergedEmpty
          }
        ]}
        style={this.cssVars as CSSProperties}
      >
        <div class={`${mergedClsPrefix}-data-table-wrapper`}>
          <MainTable ref="mainTableInstRef" />
        </div>
        <Transition name="fade-in-scale-up-transition">
          {{
            default: () => {
              return this.loading ? (
                <div class={`${mergedClsPrefix}-data-table-loading-wrapper`}>
                  {resolveSlot($slots.loading, () => [
                    <BaseLoading
                      clsPrefix={mergedClsPrefix}
                      strokeWidth={20}
                      {...spinProps}
                    />
                  ])}
                </div>
              ) : null
            }
          }}
        </Transition>
      </div>
    )
    return result
  }
})
