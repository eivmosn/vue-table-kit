import type { CNode } from 'css-render'
import { c, cB, cE, cM, cNotM } from '../../../_utils/cssr'
import { fadeInScaleUpTransition } from '../../../_utils/transitions/fade-in-scale-up.cssr'
import { iconSwitchTransition } from '../../../_utils/transitions/icon-switch.cssr'

const fixedColumnStyle = createFixedColumnStyle()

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
// --i-th-text-color
// --i-td-text-color
// --i-th-font-weight
// --i-empty-padding
// --i-resizable-container-size
// --i-resizable-size
// --i-loading-size
// --i-loading-color
// --i-opacity-loading

// --indent-offset for ellipsis & expand trigger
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
    --i-merged-td-color-striped: var(--i-td-color-striped);
  `, [
    cB('data-table-wrapper', `
      flex-grow: 1;
      display: flex;
      flex-direction: column;
    `),
    cM('empty', [
      cB('data-table-base-table', `
        height: 100%;
        display: flex;
        flex-direction: column;
      `),
      cB('data-table-base-table-body', [
        `height: 100%;`,
        cB('scrollbar-content', `
          height: 100%;
          display: flex;
          flex-direction: column;
        `)
      ])
    ]),
    cM('flex-height', [
      c('>', [
        cB('data-table-wrapper', `
          min-height: 0;
          overflow: hidden;
        `, [
          c('>', [
            cB('data-table-base-table', `
              display: flex;
              flex-direction: column;
              flex-grow: 1;
              min-height: 0;
              overflow: hidden;
            `, [
              c('>', [
                cB('data-table-base-table-body', `
                  min-height: 0;
                  flex-basis: 0;
                `, [
                  // last-child means there is no empty icon
                  // body is a scrollbar, we need to override height 100%
                  c('&:last-child', 'flex-grow: 1;')
                ])
              ])
            ])
          ])
        ])
      ])
    ]),
    c('>', [
      cB('data-table-loading-wrapper', `
        color: var(--i-loading-color);
        font-size: var(--i-loading-size);
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translateX(-50%) translateY(-50%);
        transition: color .3s var(--i-bezier);
        display: flex;
        align-items: center;
        justify-content: center;
      `, [
        fadeInScaleUpTransition({
          originalTransform: 'translateX(-50%) translateY(-50%)'
        })
      ])
    ]),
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
        margin: calc(var(--i-th-padding) * -1);
        padding: var(--i-th-padding);
        box-sizing: border-box;
      `),
      cM('striped', 'background-color: var(--i-merged-td-color-striped);', [
        cB('data-table-td', 'background-color: var(--i-merged-td-color-striped);')
      ]),
      cNotM('summary', [
        c('&:hover', 'background-color: var(--i-merged-td-color-hover);', [
          c('>', [
            cB('data-table-td', 'background-color: var(--i-merged-td-color-hover);')
          ])
        ])
      ]),
      cM('row-dragging', `
        opacity: .55;
      `)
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
      cB('data-table-resize-button', `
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
    ]),
    cB('data-table-td', `
      padding: var(--i-td-padding);
      text-align: start;
      box-sizing: border-box;
      border: none;
      background-color: var(--i-merged-td-color);
      color: var(--i-td-text-color);
      border-bottom: 1px solid var(--i-merged-border-color);
      transition:
        box-shadow .3s var(--i-bezier),
        background-color .3s var(--i-bezier),
        border-color .3s var(--i-bezier),
        color .3s var(--i-bezier);
    `, [
      cM('expand', [
        cB('data-table-expand-trigger', `
          margin-right: 0;
        `)
      ]),
      cM('last-row', `
        border-bottom: 0 solid var(--i-merged-border-color);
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
        `, [
          c('&:active', `
            cursor: grabbing;
          `),
          c('&:hover', [
            cE('number', `
              opacity: 0;
            `),
            cE('handle', `
              opacity: 1;
            `)
          ])
        ]),
        cE('number', `
          transition: opacity .12s var(--i-bezier);
        `),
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
      ]),
      fixedColumnStyle
    ]),
    cB('data-table-empty', `
      box-sizing: border-box;
      padding: var(--i-empty-padding);
      flex-grow: 1;
      flex-shrink: 0;
      opacity: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: opacity .3s var(--i-bezier);
    `, [
      cM('hide', `
        opacity: 0;
      `)
    ]),
    cB('data-table-wrapper', `
      position: relative;
      opacity: 1;
      transition: opacity .3s var(--i-bezier), border-color .3s var(--i-bezier);
      border-top-left-radius: var(--i-border-radius);
      border-top-right-radius: var(--i-border-radius);
      line-height: var(--i-line-height);
    `),
    cM('loading', [
      cB('data-table-wrapper', `
        opacity: var(--i-opacity-loading);
        pointer-events: none;
      `, [
        c('&::after', `
      content: "";
      position: absolute;
      inset: 0;
      z-index: 3;
      background-color: rgba(220,220,220,0.4);
    `)
      ])
    ]),
    cM('single-column', [
      cB('data-table-td', `
        border-bottom: 0 solid var(--i-merged-border-color);
      `, [
        c('&::after, &::before', `
          bottom: 0 !important;
        `)
      ])
    ]),
    cNotM('single-line', [
      cB('data-table-th', `
        border-right: 1px solid var(--i-merged-border-color);
      `, [
        cM('last', `
          border-right: 0 solid var(--i-merged-border-color);
        `)
      ]),
      cB('data-table-td', `
        border-right: 1px solid var(--i-merged-border-color);
      `, [
        cM('last-col', `
          border-right: 0 solid var(--i-merged-border-color);
        `)
      ])
    ]),
    cM('bordered', [
      cB('data-table-wrapper', `
        border: 1px solid var(--i-merged-border-color);
        border-bottom-left-radius: var(--i-border-radius);
        border-bottom-right-radius: var(--i-border-radius);
        overflow: hidden;
      `)
    ]),
    cB('data-table-base-table', [
      cM('transition-disabled', [
        cB('data-table-th', [c('&::after, &::before', 'transition: none;')]),
        cB('data-table-td', [c('&::after, &::before', 'transition: none;')])
      ])
    ]),
    cM('bottom-bordered', [
      cB('data-table-td', [
        cM('last-row', `
          border-bottom: 1px solid var(--i-merged-border-color);
        `)
      ])
    ]),
    cB('data-table-table', `
      font-variant-numeric: tabular-nums;
      width: 100%;
      word-break: break-word;
      transition: background-color .3s var(--i-bezier);
      border-collapse: separate;
      border-spacing: 0;
      background-color: var(--i-merged-td-color);
    `),
    // 数据区空白（minHeight 撑出的 scrollbar 容器区域）背景与单元格一致，
    // 避免 dark 模式下透出白色
    cB('data-table-base-table-body', `
      background-color: var(--i-merged-td-color);
    `),
    cB('data-table-base-table-header', `
      border-top-left-radius: calc(var(--i-border-radius) - 1px);
      border-top-right-radius: calc(var(--i-border-radius) - 1px);
      z-index: 3;
      overflow: scroll;
      flex-shrink: 0;
      transition: border-color .3s var(--i-bezier);
      scrollbar-width: none;
    `, [
      c('&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb', `
        display: none;
        width: 0;
        height: 0;
      `)
    ]),
    cB('data-table-base-table-summary', `
      position: relative;
      z-index: 2;
      overflow: hidden;
      flex-shrink: 0;
      margin-top: -1px;
      border-top: 1px solid var(--i-merged-border-color);
      background-color: var(--i-merged-th-color);
      scrollbar-width: none;
    `, [
      cB('data-table-td', [
        cM('last-row', `
          border-bottom: 0 solid var(--i-merged-border-color);
        `)
      ]),
      c('&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb', `
        display: none;
        width: 0;
        height: 0;
      `)
    ])
  ]),
  cB('data-table-resize-indicator', `
    position: fixed;
    width: 2px;
    pointer-events: none;
    z-index: 4000;
  `, [
    cE('label', `
      position: absolute;
      top: 50%;
      right: 12px;
      padding: 3px 8px;
      border-radius: 3px;
      font-size: var(--i-font-size);
      line-height: 20px;
      white-space: nowrap;
      transform: translateY(-50%);
    `)
  ]),
  cB('data-table-row-drag-preview', `
    position: fixed;
    left: 0;
    top: 0;
    z-index: 5000;
    max-width: 200px;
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
  ]),
])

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
    `, [
      // 右固定列的左边界不能依赖滚动列的 border-right：滚动过程中
      // 中间列会覆盖它，只有滚动到最右侧时才看得到。使用固定列自身
      // 的伪元素绘制分隔线，确保任何 scrollLeft 下都可见。
      c('&::before', `
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        left: -1px;
        width: 1px;
        background-color: var(--i-merged-border-color);
        pointer-events: none;
      `)
    ])
  ]
}
