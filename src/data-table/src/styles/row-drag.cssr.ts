import { c, cB, cE, cM } from '../../../_utils/cssr'

/** Row drag styles scoped under the data table root. */
export const rowDragTableStyles = [
  cM('row-dragging', [
    c('&,& *', 'cursor: grabbing !important;'),
    cB('data-table-index', [
      cM('draggable', 'cursor: grabbing !important;')
    ]),
    cB('data-table-th', 'cursor: grabbing !important;'),
    cB('data-table-td', 'cursor: grabbing !important;')
  ]),
  cB('data-table-tr', [
    cM('row-dragging', 'opacity: .55;')
  ]),
  cB('data-table-td', [
    cB('data-table-index', `
      position: relative;
      display: flex;
      width: 100%;
      min-height: 28px;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      line-height: var(--i-line-height);
    `, [
      cM('draggable', `
        cursor: grab;
        user-select: none;
        touch-action: none;
      `, [
        c('&:active', 'cursor: grabbing;'),
        c('&:hover', [
          cE('number', 'opacity: 0;'),
          cE('handle', 'opacity: 1;')
        ])
      ]),
      cE('number', 'transition: opacity .12s var(--i-bezier);'),
      cE('handle', `
        position: absolute;
        top: 50%;
        left: 50%;
        display: grid;
        grid-template-columns: repeat(2, 3px);
        gap: 3px;
        opacity: 0;
        transform: translate(-50%, -50%);
        transition: opacity .12s var(--i-bezier);
      `, [
        c('i', `
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background-color: currentColor;
        `)
      ])
    ])
  ])
]

/** Fixed-position row drag preview and insertion indicator. */
export const rowDragOverlayStyles = [
  cB('data-table-row-drag-preview', `
    position: fixed;
    left: 0;
    top: 0;
    z-index: 5000;
    max-width: 200px;
    min-width: 45px;
    overflow: hidden;
    padding: 3px 9px;
    border: 0;
    border-radius: 999px;
    background-color: var(--i-loading-color);
    box-shadow: 0 3px 8px rgba(0, 0, 0, .18);
    color: #fff;
    font-size: var(--i-font-size);
    line-height: 18px;
    opacity: 1;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
    backface-visibility: hidden;
    will-change: transform;
  `),
  cB('data-table-row-drag-indicator', `
    position: fixed;
    left: 0;
    top: 0;
    z-index: 4999;
    height: 2px;
    background-color: var(--i-loading-color);
    opacity: 0;
    pointer-events: none;
    backface-visibility: hidden;
    will-change: transform, width, height;
  `, [
    cM('inside', `
      border: 2px solid var(--i-loading-color);
      box-sizing: border-box;
      background-color: transparent;
    `)
  ])
]
