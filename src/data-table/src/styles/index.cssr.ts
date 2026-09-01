import { c, cB } from '../../../_utils/cssr'
import { dataTableCellStyles } from './cell.cssr'
import { columnResizeIndicatorStyle } from './column-resize.cssr'
import { dataTableLayoutStyles } from './layout.cssr'
import { rowDragOverlayStyles, rowDragTableStyles } from './row-drag.cssr'
import { dataTableTableStyles } from './table.cssr'

// vars:
// --i-font-size
// --i-th-padding
// --i-td-padding
// --i-bezier
// --i-border-radius
// --i-line-height
// --i-border-color
// --i-th-color
// --i-th-color-hover
// --i-td-color
// --i-td-color-hover
// --i-td-color-hover-column
// --i-td-color-hover-cross
// --i-th-text-color
// --i-td-text-color
// --i-th-font-weight
// --i-empty-padding
// --i-resizable-container-size
// --i-resizable-size
// --i-loading-size
// --i-loading-color
// --i-opacity-loading

export default c([
  cB('data-table', `
    width: 100%;
    font-size: var(--i-font-size);
    display: flex;
    flex-direction: column;
    position: relative;
    --i-merged-th-color: var(--i-th-color);
    --i-merged-td-color: var(--i-td-color);
    --i-merged-border-color: var(--i-border-color);
    --i-merged-th-color-hover: var(--i-th-color-hover);
    --i-merged-td-color-hover: var(--i-td-color-hover);
    --i-merged-td-color-hover-column: var(--i-td-color-hover-column, var(--i-td-color-hover));
    --i-merged-td-color-hover-cross: var(--i-td-color-hover-cross, var(--i-merged-td-color-hover-column));
    --i-merged-td-color-striped: var(--i-td-color-striped);
  `, [
    ...rowDragTableStyles,
    ...dataTableLayoutStyles,
    ...dataTableCellStyles,
    ...dataTableTableStyles
  ]),
  columnResizeIndicatorStyle,
  ...rowDragOverlayStyles,
])
