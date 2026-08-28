import type { CSSProperties, PropType } from 'vue'
import type {
  VirtualListColumn,
  VirtualListItemData,
  VirtualListRenderCol,
  VirtualListRenderItemWithCols,
  VirtualListScrollToOptions
} from '../types'
import { beforeNextFrameOnce, depx, pxfy } from 'seemly'
import {
  computed,
  defineComponent,
  h,
  mergeProps,
  onActivated,
  onDeactivated,
  onMounted,
  ref,
  toRef,
  watch
} from 'vue'
import { ResizeObserver } from '../../../../_internal'
import useStyle from '../../../../_mixins/use-style'
import { ensureMaybeTouch, ensureWheelScale } from '../config'
import { VariableHeightIndex } from '../core/variable-height'
import style from '../styles/index.cssr'
import { useXScroll } from './use-x-scroll'
import { VirtualListRow } from './virtual-list-row'

export interface ScrollTo {
  (x: number, y: number): void
  (options: { left?: number, top?: number } & CommonScrollToOptions): void
  (options: { index: number } & CommonScrollToOptions): void
  (options: { key: string | number } & CommonScrollToOptions): void
  (options: { position: 'top' | 'bottom' } & CommonScrollToOptions): void
  (options: VirtualListScrollToOptions): void
}

export interface CommonScrollToOptions {
  behavior?: ScrollBehavior
  debounce?: boolean
}

export interface VirtualListInst {
  listElRef: HTMLElement
  itemsElRef: HTMLElement | null
  scrollTo: ScrollTo
  remeasure: () => void
}

export default defineComponent({
  name: 'VirtualList',
  inheritAttrs: false,
  props: {
    showScrollbar: {
      type: Boolean,
      default: true
    },
    columns: {
      type: Array as PropType<VirtualListColumn[]>,
      default: () => []
    },
    renderCol: Function as PropType<VirtualListRenderCol>,
    renderItemWithCols: Function as PropType<VirtualListRenderItemWithCols>,
    items: {
      type: Array as PropType<VirtualListItemData[]>,
      default: () => []
    },
    // 作为最小行高的基线值，用于初始估算
    itemSize: {
      type: Number,
      required: true
    },
    itemResizable: Boolean,
    itemsStyle: [String, Object] as PropType<string | CSSProperties>,
    visibleItemsTag: {
      type: [String, Object] as PropType<string | object>,
      default: 'div'
    },
    visibleItemsProps: Object,
    ignoreItemResize: Boolean,
    onScroll: Function as PropType<(event: Event) => void>,
    onWheel: Function as PropType<(event: WheelEvent) => void>,
    onResize: Function as PropType<(entry: ResizeObserverEntry) => void>,
    defaultScrollKey: [Number, String],
    defaultScrollIndex: Number,
    keyField: {
      type: String,
      default: 'key'
    },
    paddingTop: {
      type: [Number, String],
      default: 0
    },
    paddingBottom: {
      type: [Number, String],
      default: 0
    }
  },
  setup(props) {
    useStyle('-virtual-list', style)

    const totalWidthRef = computed(() => {
      if (props.renderCol == null && props.renderItemWithCols == null)
        return undefined
      if (props.columns.length === 0)
        return undefined
      let width = 0
      props.columns.forEach((column) => {
        width += column.width
      })
      return width
    })

    const { scrollLeftRef, listWidthRef } = useXScroll({
      columnsRef: toRef(props, 'columns'),
      renderColRef: toRef(props, 'renderCol'),
      renderItemWithColsRef: toRef(props, 'renderItemWithCols')
    })

    const listElRef = ref<HTMLElement | null>(null)
    const listHeightRef = ref<number | undefined>(undefined)

    // 变长行高索引：结构变化时 rebuild（复用实例保留偏移），尺寸变化时增量 setHeight。
    const heightIndex = new VariableHeightIndex(props.itemSize)
    const keyToIndexRef = ref(new Map<string | number, number>())
    const heightVersionRef = ref(0)
    let previousItemKeys: Array<string | number> | undefined
    let previousKeyField: string | undefined

    // items 结构或 keyField 变化时重建索引（watch 保证在读取前执行，且非首屏也触发）
    watch(
      () => [props.items, props.keyField] as const,
      ([items, keyField]) => {
        const itemKeys = items.map(item => item[keyField] as string | number)
        // Rendering can replace the items array for unrelated reactive updates
        // (hover, editing, conditional styles, etc.). If the key sequence is
        // unchanged, row positions and measured heights are still valid, so
        // avoid rebuilding the O(n) index.
        if (
          previousItemKeys !== undefined
          && previousKeyField === keyField
          && itemKeys.length === previousItemKeys.length
          && itemKeys.every((key, index) => key === previousItemKeys![index])
        ) {
          return
        }
        const keyToIndex = new Map<string | number, number>()
        itemKeys.forEach((key, i) => {
          keyToIndex.set(key, i)
        })
        keyToIndexRef.value = keyToIndex
        heightIndex.rebuild(items.length, i => items[i][keyField] as string | number)
        heightVersionRef.value++
        previousItemKeys = itemKeys
        previousKeyField = keyField
      },
      { immediate: true }
    )

    const scrollTopRef = ref(0)
    const startIndexRef = computed(() => {
      // 依赖 heightVersion，结构/尺寸变化时强制重算窗口
      void heightVersionRef.value
      return Math.max(
        heightIndex.indexAt(scrollTopRef.value - depx(props.paddingTop)) - 1,
        0
      )
    })

    const viewportItemsRef = computed(() => {
      const { value: listHeight } = listHeightRef
      if (listHeight === undefined)
        return []
      const { items } = props
      const startIndex = startIndexRef.value
      const viewportEndOffset
        = heightIndex.offsetOf(startIndex) + listHeight
      // Use measured prefix sums instead of the baseline row height. This
      // prevents under-rendering (and visible blank space) when rows are
      // substantially taller than the initial estimate.
      const endIndex = Math.min(
        heightIndex.indexAt(viewportEndOffset) + 1,
        items.length - 1
      )
      const viewportItems: VirtualListItemData[] = []
      for (let i = startIndex; i <= endIndex; ++i)
        viewportItems.push(items[i])
      return viewportItems
    })

    const scrollTo: ScrollTo = (
      options: VirtualListScrollToOptions | number,
      y?: number
    ): void => {
      if (typeof options === 'number') {
        scrollToPosition(options, y, 'auto')
        return
      }
      const {
        left,
        top,
        index,
        key,
        position,
        behavior,
        debounce = true
      } = options
      if (left !== undefined || top !== undefined) {
        scrollToPosition(left, top, behavior)
      }
      else if (index !== undefined) {
        scrollToIndex(index, behavior, debounce)
      }
      else if (key !== undefined) {
        const toIndex = keyToIndexRef.value.get(key)
        if (toIndex !== undefined)
          scrollToIndex(toIndex, behavior, debounce)
      }
      else if (position === 'bottom') {
        scrollToPosition(0, Number.MAX_SAFE_INTEGER, behavior)
      }
      else if (position === 'top') {
        scrollToPosition(0, 0, behavior)
      }
    }

    let isDeactivated = false
    let activateStateInitialized = false
    onMounted(() => {
      const { defaultScrollIndex, defaultScrollKey } = props
      if (defaultScrollIndex !== undefined && defaultScrollIndex !== null)
        scrollTo({ index: defaultScrollIndex })
      else if (defaultScrollKey !== undefined && defaultScrollKey !== null)
        scrollTo({ key: defaultScrollKey })
    })
    onActivated(() => {
      isDeactivated = false
      if (!activateStateInitialized) {
        activateStateInitialized = true
        return
      }
      // remount
      scrollTo({ top: scrollTopRef.value, left: scrollLeftRef.value })
    })
    onDeactivated(() => {
      isDeactivated = true
      if (!activateStateInitialized)
        activateStateInitialized = true
    })

    let anchorIndex: number | undefined
    let anchorTimerId: number | null = null

    function scrollToIndex(
      index: number,
      behavior: ScrollToOptions['behavior'],
      debounce: boolean
    ): void {
      const listEl = listElRef.value
      if (listEl == null)
        return
      const targetTop = heightIndex.offsetOf(index) + depx(props.paddingTop)
      if (!debounce) {
        listEl.scrollTo({
          left: 0,
          top: targetTop,
          behavior
        })
      }
      else {
        anchorIndex = index
        if (anchorTimerId !== null)
          window.clearTimeout(anchorTimerId)
        anchorTimerId = window.setTimeout(() => {
          anchorIndex = undefined
          anchorTimerId = null
        }, 16)

        const { scrollTop, offsetHeight } = listEl
        if (targetTop > scrollTop) {
          const itemSize = heightIndex.getHeight(index)
          if (targetTop + itemSize <= scrollTop + offsetHeight) {
            // do nothing
          }
          else {
            listEl.scrollTo({
              left: 0,
              top: targetTop + itemSize - offsetHeight,
              behavior
            })
          }
        }
        else {
          listEl.scrollTo({
            left: 0,
            top: targetTop,
            behavior
          })
        }
      }
    }

    function scrollToPosition(
      left: number | undefined,
      top: number | undefined,
      behavior: ScrollToOptions['behavior']
    ): void {
      const listEl = listElRef.value
      if (listEl == null)
        return
      listEl.scrollTo({ left, top, behavior })
    }

    function handleItemResize(
      key: string | number,
      entry: ResizeObserverEntry
    ): void {
      if (isDeactivated || props.ignoreItemResize)
        return
      if (isHideByVShow(entry.target as HTMLElement))
        return

      const index = keyToIndexRef.value.get(key)
      if (index === undefined)
        return

      const previousHeight = heightIndex.getHeight(index)
      const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height
      if (height === previousHeight)
        return

      // 记录偏移以便结构变化重建时恢复
      heightIndex.recordOffset(key, height)
      // 增量更新，O(log n)
      const delta = heightIndex.setHeight(index, height)
      if (delta === 0)
        return

      const listEl = listElRef.value
      if (listEl != null) {
        if (anchorIndex === undefined) {
          const previousHeightSum = heightIndex.offsetOf(index)
          if (listEl.scrollTop > previousHeightSum)
            listEl.scrollBy(0, delta)
        }
        else {
          if (index < anchorIndex) {
            listEl.scrollBy(0, delta)
          }
          else if (index === anchorIndex) {
            const previousHeightSum = heightIndex.offsetOf(index)
            if (
              height + previousHeightSum
              > listEl.scrollTop + listEl.offsetHeight
            ) {
              listEl.scrollBy(0, delta)
            }
          }
        }
        syncViewport()
      }
      // 行高变化触发下游样式（总高度 / translateY）重新求值
      heightVersionRef.value++
    }

    /**
     * 布局级变化（如列宽拖拽）后重置行高测量。
     *
     * 列宽变化会让所有行的文字换行/高度系统性改变，此时既有的行高偏移已经
     * 失效，必须清空并回到基准行高重新估算，再由 ResizeObserver 逐步精确。
     */
    function remeasure(): void {
      heightIndex.clearOffsets()
      heightIndex.rebuild(
        props.items.length,
        i => props.items[i][props.keyField] as string | number
      )
      heightVersionRef.value++
    }

    const mayUseWheel = !ensureMaybeTouch()
    let wheelCatched = false

    function handleListScroll(e: UIEvent): void {
      props.onScroll?.(e)
      if (!mayUseWheel || !wheelCatched)
        syncViewport()
    }

    function handleListWheel(e: WheelEvent): void {
      props.onWheel?.(e)
      if (mayUseWheel) {
        const listEl = listElRef.value
        if (listEl != null) {
          if (e.deltaX === 0) {
            if (listEl.scrollTop === 0 && e.deltaY <= 0)
              return
            if (
              listEl.scrollTop + listEl.offsetHeight >= listEl.scrollHeight
              && e.deltaY >= 0
            ) {
              return
            }
          }
          e.preventDefault()
          listEl.scrollTop += e.deltaY / ensureWheelScale()
          listEl.scrollLeft += e.deltaX / ensureWheelScale()
          syncViewport()
          wheelCatched = true
          beforeNextFrameOnce(() => {
            wheelCatched = false
          })
        }
      }
    }

    function handleListResize(entry: ResizeObserverEntry): void {
      if (isDeactivated)
        return
      if (isHideByVShow(entry.target as HTMLElement))
        return
      if (props.renderCol == null && props.renderItemWithCols == null) {
        if (entry.contentRect.height === listHeightRef.value)
          return
      }
      else {
        if (
          entry.contentRect.height === listHeightRef.value
          && entry.contentRect.width === listWidthRef.value
        ) {
          return
        }
      }
      listHeightRef.value = entry.contentRect.height
      listWidthRef.value = entry.contentRect.width
      const { onResize } = props
      if (onResize !== undefined)
        onResize(entry)
    }

    function syncViewport(): void {
      const listEl = listElRef.value
      if (listEl == null)
        return
      scrollTopRef.value = listEl.scrollTop
      scrollLeftRef.value = listEl.scrollLeft
    }

    function isHideByVShow(el: HTMLElement): boolean {
      let cursor: HTMLElement | null = el
      while (cursor !== null) {
        if (cursor.style.display === 'none')
          return true
        cursor = cursor.parentElement
      }
      return false
    }

    const itemsStyleRef = computed(() => {
      void heightVersionRef.value
      const { itemResizable } = props
      const height = pxfy(heightIndex.total())
      return [
        props.itemsStyle,
        {
          boxSizing: 'content-box',
          width: pxfy(totalWidthRef.value),
          height: itemResizable ? '' : height,
          minHeight: itemResizable ? height : '',
          paddingTop: pxfy(props.paddingTop),
          paddingBottom: pxfy(props.paddingBottom)
        }
      ]
    })

    const visibleItemsStyleRef = computed(() => {
      void heightVersionRef.value
      return {
        transform: `translateY(${pxfy(heightIndex.offsetOf(startIndexRef.value))})`
      }
    })

    return {
      listHeight: listHeightRef,
      keyToIndex: keyToIndexRef,
      itemsStyle: itemsStyleRef,
      visibleItemsStyle: visibleItemsStyleRef,
      viewportItems: viewportItemsRef,
      listElRef,
      itemsElRef: ref<HTMLElement | null>(null),
      scrollTo,
      handleListResize,
      handleListScroll,
      handleListWheel,
      handleItemResize,
      remeasure
    }
  },
  render() {
    const { itemResizable, keyField, keyToIndex, visibleItemsTag } = this
    const result = h(ResizeObserver, { onResize: this.handleListResize }, {
      default: () => h(
        'div',
        mergeProps(this.$attrs, {
          class: [
            'i-virtual-list',
            this.showScrollbar && 'i-virtual-list--show-scrollbar'
          ],
          onScroll: this.handleListScroll,
          onWheel: this.handleListWheel,
          ref: 'listElRef'
        }),
        [
          this.items.length !== 0
            ? h('div', {
                ref: 'itemsElRef',
                class: 'i-virtual-list-items',
                style: this.itemsStyle
              }, [
                h(
                  visibleItemsTag as any,
                  Object.assign(
                    {
                      class: 'i-virtual-list-visible-items',
                      style: this.visibleItemsStyle
                    },
                    this.visibleItemsProps
                  ),
                  {
                    default: () => {
                      const { renderCol, renderItemWithCols } = this
                      return this.viewportItems.map((item) => {
                        const key = item[keyField]
                        const index = keyToIndex.get(key)
                        const renderedCols
                          = renderCol != null
                            ? h(VirtualListRow, { index, item })
                            : undefined
                        const renderedItemWithCols
                          = renderItemWithCols != null
                            ? h(VirtualListRow, { index, item })
                            : undefined
                        const itemVNode = (this.$slots.default as any)({
                          item,
                          renderedCols,
                          renderedItemWithCols,
                          index
                        })[0]
                        if (itemResizable) {
                          return h(ResizeObserver, {
                            key,
                            onResize: (entry: ResizeObserverEntry) =>
                              this.handleItemResize(key, entry)
                          }, {
                            default: () => itemVNode
                          })
                        }
                        itemVNode.key = key
                        return itemVNode
                      })
                    }
                  }
                )
              ])
            : this.$slots.empty?.()
        ]
      )
    })
    return result
  }
})
