import type { CNode } from 'css-render'
import { c, cB, cE, cM, cNotM } from '../../../_utils/cssr'
import { iconSwitchTransition } from '../../../_utils/transitions/icon-switch.cssr'
import { columnResizeButtonStyle } from './column-resize.cssr'

const fixedColumnStyle = createFixedColumnStyle()

/**
 * 单元格与表头相关样式：展开占位、缩进、树形单元格、展开触发器、
 * thead/tfoot/tr/th/td 及内置单元格类型。
 * 模板字符串内的缩进与拆分前保持完全一致，保证渲染出的 CSS 逐字节不变。
 */
export const dataTableCellStyles: CNode[] = [
  cB('data-table-expand-placeholder', `
      margin-right: 8px;
      display: inline-block;
      flex-shrink: 0;
      width: 16px;
      height: 1px;
    `),
  cB('data-table-indent', `
      display: inline-block;
      flex-shrink: 0;
      height: 1px;
    `),
  cB('data-table-tree-cell', `
      display: flex;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      align-items: center;
      box-sizing: border-box;
    `, [
    cE('content', `
        max-width: 100%;
        min-width: 0;
        flex: 1;
      `),
    cM('ellipsis', `
        overflow: hidden;
        white-space: nowrap;
      `, [
      cE('content', `
          width: 0;
          overflow: hidden;
        `, [
        cB('ellipsis', `
            display: block;
            width: 100%;
            max-width: 100%;
          `)
      ])
    ])
  ]),
  cB('data-table-expand-trigger', `
      display: inline-flex;
      flex-shrink: 0;
      cursor: pointer;
      font-size: 16px;
      vertical-align: -0.2em;
      position: relative;
      width: 16px;
      height: 16px;
      color: var(--i-td-text-color);
      transition: color .3s var(--i-bezier);
    `, [
    cM('expanded', [
      cB('icon', 'transform: rotate(90deg);', [
        iconSwitchTransition({
          originalTransform: 'rotate(90deg)'
        })
      ]),
      cB('base-icon', 'transform: rotate(90deg);', [
        iconSwitchTransition({
          originalTransform: 'rotate(90deg)'
        })
      ])
    ]),
    cB('base-loading', `
        color: var(--i-loading-color);
        transition: color .3s var(--i-bezier);
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
      `, [
      iconSwitchTransition()
    ]),
    cB('icon', `
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
      `, [
      iconSwitchTransition()
    ]),
    cB('base-icon', `
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
      `, [
      iconSwitchTransition()
    ])
  ]),
  cB('data-table-thead', `
      transition: background-color .3s var(--i-bezier);
      background-color: var(--i-merged-th-color);
    `),
  cB('data-table-tfoot', `
      background-color: var(--i-merged-th-color);
    `),
  cB('data-table-tr', `
      position: relative;
      box-sizing: border-box;
      background-clip: padding-box;
      transition: background-color .3s var(--i-bezier);
    `, [
    cB('data-table-expand', `
        position: sticky;
        left: 0;
        overflow: hidden;
        /* The parent body cell has no padding in sticky mode, so the detail
           container can provide the body spacing directly. */
        margin: 0;
        padding: var(--i-td-padding);
        box-sizing: border-box;
      `),
    cM('striped', 'background-color: var(--i-merged-td-color-striped);', [
      cB('data-table-td', 'background-color: var(--i-merged-td-color-striped);')
    ]),
    cNotM('summary', [
      c('&:hover', 'background-color: var(--i-merged-td-color-hover);', [
        c('>', [
          cB('data-table-td', 'background-color: var(--i-merged-td-color-hover);')
        ]),
        c('>', [
          cB('data-table-td', '', [
            cM('hover-column', 'background-color: var(--i-merged-td-color-hover-cross);')
          ])
        ])
      ])
    ]),
  ]),
  cB('data-table-th', `
      padding: var(--i-th-padding);
      position: relative;
      text-align: start;
      box-sizing: border-box;
      background-color: var(--i-merged-th-color);
      border-color: var(--i-merged-border-color);
      border-bottom: 1px solid var(--i-merged-border-color);
      color: var(--i-th-text-color);
      transition:
        border-color .3s var(--i-bezier),
        color .3s var(--i-bezier),
        background-color .3s var(--i-bezier);
      font-weight: var(--i-th-font-weight);
    `, [
    fixedColumnStyle,
    cM('selection', `
        padding: 0;
        text-align: center;
        line-height: 0;
        z-index: 3;
      `),
    cM('index', `
        padding: 0;
        text-align: center;
      `),
    cE('title-wrapper', `
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        max-width: 100%;
      `, [
      cE('title', `
          flex: 1;
          min-width: 0;
        `)
    ]),
    cE('ellipsis', `
        display: inline-block;
        vertical-align: bottom;
        text-overflow: ellipsis;
        overflow: hidden;
        white-space: nowrap;
        max-width: 100%;
      `),
    cM('hover', `
        background-color: var(--i-merged-th-color-hover);
      `),
    cM('hover-column', `
        background-color: var(--i-merged-td-color-hover-column);
      `),
    columnResizeButtonStyle
  ]),
  cB('data-table-td', `
      padding: var(--i-td-padding);
      text-align: start;
      box-sizing: border-box;
      border: none;
      background-color: var(--i-merged-td-color);
      color: var(--i-td-text-color);
      /* Keep the separator inside the cell so it does not affect row layout. */
      border-bottom: 0;
      box-shadow: inset 0 -1px var(--i-merged-border-color);
      transition:
        box-shadow .3s var(--i-bezier),
        background-color .3s var(--i-bezier),
        border-color .3s var(--i-bezier),
        color .3s var(--i-bezier);
    `, [
    cM('hover-column', `
        background-color: var(--i-merged-td-color-hover-column);
      `),
    cM('expand', [
      cB('data-table-expand-trigger', `
          margin-right: 0;
        `)
    ]),
    cM('last-row', `
        box-shadow: none;
      `),
    // Sticky expanded content owns the body-cell padding itself. Removing
    // the parent padding keeps its left edge aligned with regular rows and
    // avoids relying on invalid `calc()` expressions for shorthand values.
    cM('expanded', `
        padding: 0;
      `),
    cM('show-line', 'position: relative;', [
      // fixed-left：线在右边框（朝向内容侧）
      c('&::before', `
          content: "";
          position: absolute;
          top: 100%;
          right: -1px;
          width: 1px;
          height: var(--i-show-line-gap, 0);
          background-color: var(--i-merged-border-color);
          pointer-events: none;
        `)
    ]),
    cM('show-line-left', 'position: relative;', [
      // fixed-right：线在左边框（朝向内容侧）
      c('&::after', `
          content: "";
          position: absolute;
          top: 100%;
          left: -1px;
          width: 1px;
          height: var(--i-show-line-gap, 0);
          background-color: var(--i-merged-border-color);
          pointer-events: none;
        `)
    ]),
    cM('summary', `
        background-color: var(--i-merged-th-color);
      `),
    cM('hover', `
        background-color: var(--i-merged-td-color-hover);
      `),
    cM('virtual-spacer', `
        height: 0;
        padding: 0;
        border: 0;
        visibility: hidden;
        pointer-events: none;
      `),
    cE('ellipsis', `
        display: inline-block;
        text-overflow: ellipsis;
        overflow: hidden;
        white-space: nowrap;
        max-width: 100%;
        vertical-align: bottom;
      `),
    cM('selection, expand', `
        text-align: center;
        padding: 0;
        line-height: 0;
      `),
    cM('index', `
        padding: 0;
        text-align: center;
      `),
    fixedColumnStyle
  ])
]

function createFixedColumnStyle(): CNode[] {
  return [
    cM('fixed-left', `
      left: 0;
      position: sticky;
      z-index: 2;
    `),
    cM('fixed-right', `
      right: 0;
      position: sticky;
      z-index: 1;
    `)
  ]
}
