import type {
  MainTableBodyRef,
  MainTableHeaderRef,
  MainTableRef,
  MainTableSummaryRef
} from './interface'
import {
  computed,
  defineComponent,
  h,
  inject,
  ref,
  watch,
  watchEffect
} from 'vue'
import { formatLength } from '../../_utils'
import { dataTableInjectionKey } from './interface'
import TableBody from './TableParts/Body'
import TableHeader from './TableParts/Header'
import TableSummary from './TableParts/Summary'

export default defineComponent({
  name: 'MainTable',
  setup() {
    const {
      mergedClsPrefixRef,
      rightFixedColumnsRef,
      leftFixedColumnsRef,
      bodyWidthRef,
      maxHeightRef,
      minHeightRef,
      flexHeightRef,
      summaryFixedRef,
      summaryRowsRef,
      showHeaderRef,
      virtualScrollHeaderRef,
      syncScrollState,
      scrollXRef
    } = inject(dataTableInjectionKey)!

    const headerInstRef = ref<MainTableHeaderRef | null>(null)
    const bodyInstRef = ref<MainTableBodyRef | null>(null)
    const summaryInstRef = ref<MainTableSummaryRef | null>(null)
    const selfElRef = ref<HTMLElement | null>(null)
    const showFixedSummaryRef = computed(
      () => summaryFixedRef.value && summaryRowsRef.value.length > 0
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
    function getSummaryElement(): HTMLElement | null {
      return summaryInstRef.value?.getScrollContainer() || null
    }
    const exposedMethods: MainTableRef = {
      getBodyElement,
      getHeaderElement,
      getSummaryElement,
      syncRowHeight(rowKey) {
        bodyInstRef.value?.syncRowHeight(rowKey)
      },
      scrollTo(arg0: any, arg1?: any) {
        bodyInstRef.value?.scrollTo(arg0, arg1)
      }
    }
    /**
     * 固定汇总区挂载或卸载后重新同步横向滚动位置。
     */
    function handleSummaryChange(): void {
      syncScrollState()
    }
    watch(summaryInstRef, handleSummaryChange, { flush: 'post' })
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
      summaryInstRef,
      bodyStyle: bodyStyleRef,
      flexHeight: flexHeightRef,
      showFixedSummary: showFixedSummaryRef,
      showHeader: showHeaderRef,
      handleBodyResize,
      scrollX: scrollXRef,
      ...exposedMethods
    }
  },
  render() {
    const { mergedClsPrefix, maxHeight, flexHeight, showHeader } = this
    const headerInBody = showHeader && maxHeight === undefined && !flexHeight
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
        <TableBody
          ref="bodyInstRef"
          bodyStyle={this.bodyStyle}
          hasExternalHeader={headerOutsideBody}
          renderHeader={headerInBody}
          flexHeight={flexHeight}
          onResize={this.handleBodyResize}
        />
        {this.showFixedSummary ? <TableSummary ref="summaryInstRef" /> : null}
      </div>
    )
  }
})
