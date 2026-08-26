import { c, cB, cE, cM } from '../../../_utils/cssr'

/** Resize handle rendered inside a header cell. */
export const columnResizeButtonStyle = cB('data-table-resize-button', `
  width: var(--i-resizable-size);
  position: absolute;
  top: 0;
  right: -2px;
  bottom: 0;
  background-color: transparent;
  cursor: col-resize;
  user-select: none;
  transition:
    background-color .3s var(--i-bezier),
    opacity .15s var(--i-bezier);
  z-index: 2;
`, [
  c('&::before', `
    width: var(--i-resizable-container-size);
    position: absolute;
    top: 0;
    left: 50%;
    bottom: 0;
    transform: translateX(-50%);
    content: '';
  `),
  cM('active', 'opacity: 0;')
])

/** Fixed-position resize guide and width label. */
export const columnResizeIndicatorStyle = cB('data-table-resize-indicator', `
  position: fixed;
  width: 2px;
  pointer-events: none;
  z-index: 4000;
`, [
  cE('label', `
    position: absolute;
    top: 50%;
    right: 8px;
    padding: 3px 8px;
    border-radius: 3px;
    font-size: var(--i-font-size);
    line-height: 20px;
    white-space: nowrap;
    transform: translateY(-50%);
  `)
])
