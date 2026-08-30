import type { CSSProperties, VNode, VNodeChild } from 'vue'
import type { RowRenderInfo } from '../../composables/use-body-data'
import type { ColItem } from '../../composables/use-group-header'
import type { VirtualListInst } from '../../virtualization'
import { h } from 'vue'
import { formatLength } from '../../../../_utils'
import { VirtualList } from '../../virtualization'
import VirtualListItemTable from './VirtualListItemTable'

/** 虚拟列表渲染参数。 */
export interface BodyVirtualListOptions {
  virtualListRef: string
  displayedData: RowRenderInfo[]
  minRowHeight: number
  clsPrefix: string
  componentId: string
  cols: ColItem[]
  scrollX: string | number | undefined
  handleMouseleave: () => void
  handleMouseover: (event: MouseEvent) => void
  handleResize: (event: ResizeObserverEntry) => void
  handleScroll: (event: Event) => void
  itemsStyle: CSSProperties
  itemResizable: boolean
  virtualScrollX: boolean
  renderRow: (options: {
    rowInfo: RowRenderInfo
    displayedRowIndex: number
    isVirtual: boolean
    isVirtualX: boolean
    startColIndex: number
    endColIndex: number
  }) => VNode
}

/**
 * 渲染纵向或横向虚拟列表。
 *
 * @param options - 虚拟列表配置和无状态行渲染器
 * @returns 虚拟列表 VNode
 */
export function renderBodyVirtualList(options: BodyVirtualListOptions): VNodeChild {
  const {
    displayedData,
    minRowHeight,
    clsPrefix,
    componentId,
    cols,
    scrollX,
    handleMouseleave,
    handleMouseover,
    handleResize,
    handleScroll,
    itemsStyle,
    itemResizable,
    virtualScrollX,
    renderRow
  } = options
  return (
    <VirtualList
      ref={options.virtualListRef}
      items={displayedData}
      itemSize={minRowHeight}
      visibleItemsTag={VirtualListItemTable}
      visibleItemsProps={{
        clsPrefix,
        id: componentId,
        cols,
        width: formatLength(scrollX),
        onMouseleave: handleMouseleave,
        onMouseover: handleMouseover
      }}
      showScrollbar={false}
      onResize={handleResize}
      onScroll={handleScroll}
      itemsStyle={itemsStyle}
      itemResizable={itemResizable}
      columns={cols}
      renderItemWithCols={virtualScrollX
        ? ({ itemIndex, item, startColIndex, endColIndex }) => renderRow({
            displayedRowIndex: itemIndex,
            isVirtual: true,
            isVirtualX: true,
            rowInfo: item as RowRenderInfo,
            startColIndex,
            endColIndex
          })
        : undefined}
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
        }) => renderedItemWithCols || renderRow({
          rowInfo: item,
          displayedRowIndex: index,
          isVirtual: true,
          isVirtualX: false,
          startColIndex: 0,
          endColIndex: 0
        })
      }}
    </VirtualList>
  )
}

/** 仅用于保持虚拟列表 ref 的公开实例类型可被调用方推断。 */
export type BodyVirtualListRef = VirtualListInst
