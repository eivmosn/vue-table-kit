import type {
  MainTableBodyRef,
  MainTableHeaderRef,
  MainTableRef,
  MainTableSummaryRef
} from '../interface'
import {
  computed,
  defineComponent,
  h,
  inject,
  ref,
  watch,
  watchEffect
} from 'vue'
import { formatLength } from '../../../_utils'
import {
  dataTableDataKey,
  dataTableLayoutKey,
  dataTableScrollKey,
  dataTableThemeKey
} from '../interface'
import TableBody from './TableBody'
import TableHeader from './TableHeader'
import TableSummary from './TableSummary'

export default defineComponent({
  name: 'MainTable',
  setup() {
    const { mergedClsPrefixRef } = inject(dataTableThemeKey)!
    const {
      rightFixedColumnsRef,
      leftFixedColumnsRef,
      bodyWidthRef,
      maxHeightRef,
      minHeightRef,
      flexHeightRef,
      showHeaderRef,
      virtualScrollHeaderRef,
      scrollXRef
    } = inject(dataTableLayoutKey)!
    const { summaryRowsRef } = inject(dataTableDataKey)!
    const { syncScrollState } = inject(dataTableScrollKey)!

    const headerInstRef = ref<MainTableHeaderRef | null>(null)
    const bodyInstRef = ref<MainTableBodyRef | null>(null)
    const topSummaryInstRef = ref<MainTableSummaryRef | null>(null)
    const bottomSummaryInstRef = ref<MainTableSummaryRef | null>(null)
    const selfElRef = ref<HTMLElement | null>(null)
    const showFixedTopSummaryRef = computed(() => summaryRowsRef.value.fixedTop.length > 0)
    const showFixedBottomSummaryRef = computed(() => summaryRowsRef.value.fixedBottom.length > 0)
    const showFixedSummaryRef = computed(
      () => showFixedTopSummaryRef.value || showFixedBottomSummaryRef.value
    )

    const fixedStateInitializedRef = ref(
      !(leftFixedColumnsRef.value.length || rightFixedColumnsRef.value.length)
    )

    const bodyStyleRef = computed(() => {
      return {
        maxHeight: formatLength(maxHeightRef.value),
        minHeight:
          formatLength(minHeightRef.value)
          || (showFixedSummaryRef.value ? '0' : undefined),
        flexGrow: showFixedSummaryRef.value ? 1 : undefined
      }
    })
    function handleBodyResize(entry: ResizeObserverEntry): void {
      bodyWidthRef.value = entry.contentRect.width
      syncScrollState()
      if (!fixedStateInitializedRef.value) {
        fixedStateInitializedRef.value = true
      }
    }
    function getHeaderElement(): HTMLElement | null {
      const { value } = headerInstRef
      if (value) {
        if (virtualScrollHeaderRef.value) {
          return value.virtualListRef?.listElRef || null
        }
        else {
          return value.$el
        }
      }
      return null
    }
    function getBodyElement(): HTMLElement | null {
      const { value } = bodyInstRef
      if (value) {
        return value.getScrollContainer()
      }
      return null
    }
    /**
     * 获取固定汇总区的横向滚动容器。
     *
     * @returns 固定汇总区元素
     */
    function getSummaryElements(): HTMLElement[] {
      return [topSummaryInstRef.value, bottomSummaryInstRef.value]
        .map(summary => summary?.getScrollContainer() || null)
        .filter((summary): summary is HTMLElement => summary !== null)
    }
    const exposedMethods: MainTableRef = {
      getBodyElement,
      getHeaderElement,
      getSummaryElements,
      syncRowHeight(rowKey) {
        bodyInstRef.value?.syncRowHeight(rowKey)
      },
      scrollTo(options, y) {
        bodyInstRef.value?.scrollTo(options, y)
      }
    }
    /**
     * 固定汇总区挂载或卸载后重新同步横向滚动位置。
     */
    function handleSummaryChange(): void {
      syncScrollState()
    }
    watch([topSummaryInstRef, bottomSummaryInstRef], handleSummaryChange, { flush: 'post' })
    watchEffect(() => {
      const { value: selfEl } = selfElRef
      if (!selfEl)
        return
      const transitionDisabledClass = `${mergedClsPrefixRef.value}-data-table-base-table--transition-disabled`
      if (fixedStateInitializedRef.value) {
        setTimeout(() => {
          selfEl.classList.remove(transitionDisabledClass)
        }, 0)
      }
      else {
        selfEl.classList.add(transitionDisabledClass)
      }
    })
    return {
      maxHeight: maxHeightRef,
      mergedClsPrefix: mergedClsPrefixRef,
      selfElRef,
      headerInstRef,
      bodyInstRef,
      topSummaryInstRef,
      bottomSummaryInstRef,
      bodyStyle: bodyStyleRef,
      flexHeight: flexHeightRef,
      showFixedSummary: showFixedSummaryRef,
      showFixedTopSummary: showFixedTopSummaryRef,
      showFixedBottomSummary: showFixedBottomSummaryRef,
      showHeader: showHeaderRef,
      handleBodyResize,
      scrollX: scrollXRef,
      ...exposedMethods
    }
  },
  render() {
    const { mergedClsPrefix, maxHeight, flexHeight, showHeader } = this
    const headerInBody
      = showHeader
        && maxHeight === undefined
        && !flexHeight
        && !this.showFixedTopSummary
    const headerOutsideBody = showHeader && !headerInBody
    return (
      <div
        class={[
          `${mergedClsPrefix}-data-table-base-table`,
          this.showFixedSummary
          && `${mergedClsPrefix}-data-table-base-table--summary-fixed`
        ]}
        ref="selfElRef"
      >
        {headerOutsideBody ? <TableHeader ref="headerInstRef" /> : null}
        {this.showFixedTopSummary ? <TableSummary position="fixed-top" ref="topSummaryInstRef" /> : null}
        <TableBody
          ref="bodyInstRef"
          bodyStyle={this.bodyStyle}
          hasExternalHeader={headerOutsideBody}
          renderHeader={headerInBody}
          flexHeight={flexHeight}
          onResize={this.handleBodyResize}
        />
        {this.showFixedBottomSummary ? <TableSummary position="fixed-bottom" ref="bottomSummaryInstRef" /> : null}
      </div>
    )
  }
})
